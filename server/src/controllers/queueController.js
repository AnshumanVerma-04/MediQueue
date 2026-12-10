import Queue from '../models/Queue.js';
import Appointment from '../models/Appointment.js';
import Patient from '../models/Patient.js';
import Doctor from '../models/Doctor.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { enqueueAppointment, generateTokenNumber, recalculateDoctorQueue } from '../services/queueService.js';
import { predictWaitingTime } from '../services/predictionService.js';
import { recordAuditLog } from '../services/auditService.js';

// GET /api/queue/my (Patient views own active queue + anonymized room board)
export const getMyQueueStatus = asyncHandler(async (req, res) => {
  const patient = await Patient.findOne({ user: req.user._id });
  if (!patient) throw new ApiError(404, 'Patient profile not found.');

  const myQueue = await Queue.findOne({
    patient: patient._id,
    status: { $in: ['Waiting', 'Checked-in', 'In consultation'] },
  })
    .populate({
      path: 'doctor',
      select: 'roomNumber availabilityStatus avgConsultMinutes delayMinutes delayReason',
      populate: [
        { path: 'user', select: 'name' },
        { path: 'department', select: 'name code floor' },
      ],
    })
    .populate('appointment', 'date timeSlot reason status visitType');

  if (!myQueue) {
    return res.json({ success: true, activeQueue: null, roomBoard: [] });
  }

  const roomBoard = await Queue.find({
    doctor: myQueue.doctor._id,
    queueDate: myQueue.queueDate,
    status: { $in: ['Waiting', 'Checked-in', 'In consultation'] },
  })
    .select('tokenNumber position estimatedWaitMinutes status priority patient')
    .sort({ position: 1 });

  const serving = roomBoard.find((entry) => entry.status === 'In consultation');
  const patientsAhead =
    myQueue.status === 'In consultation'
      ? 0
      : roomBoard.filter(
          (entry) =>
            entry.status !== 'In consultation' &&
            entry.position < myQueue.position
        ).length + (serving ? 1 : 0);

  // Never expose another patient's private info in shared roomBoard
  const anonymizedBoard = roomBoard.map((entry) => ({
    tokenNumber: entry.tokenNumber,
    position: entry.position,
    estimatedWaitMinutes: entry.estimatedWaitMinutes,
    status: entry.status,
    priority: entry.priority,
    isCurrentUser: entry.patient.equals(patient._id),
  }));

  const prediction = await predictWaitingTime({
    doctor: myQueue.doctor,
    department: myQueue.doctor.department,
    patientsAheadCount: Math.max(0, myQueue.position - 1),
  });

  return res.json({
    success: true,
    activeQueue: {
      ...myQueue.toJSON(),
      currentServingToken: serving?.tokenNumber || null,
      patientsAhead,
      prediction,
      isApproximate: true,
    },
    roomBoard: anonymizedBoard,
  });
});

// GET /api/queue/predict?doctorId=...&date=...
export const getWaitTimePrediction = asyncHandler(async (req, res) => {
  const { doctorId, date } = req.query;
  if (!doctorId) throw new ApiError(400, 'doctorId is required.');

  const doctor = await Doctor.findById(doctorId).populate('department');
  if (!doctor) throw new ApiError(404, 'Doctor not found.');

  const queueDate = date || new Date().toISOString().slice(0, 10);
  const queueLength = await Queue.countDocuments({
    doctor: doctor._id,
    queueDate,
    status: { $in: ['Waiting', 'Checked-in'] },
  });

  const prediction = await predictWaitingTime({
    doctor,
    department: doctor.department,
    patientsAheadCount: queueLength,
  });

  res.json({ success: true, doctorId: doctor._id, queueDate, queueLength, prediction });
});

// GET /api/queue/doctor (Doctor views assigned queue)
export const getDoctorQueue = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ user: req.user._id });
  if (!doctor) throw new ApiError(404, 'Doctor profile not found.');

  const queueDate = req.query.date || new Date().toISOString().slice(0, 10);
  const items = await Queue.find({
    doctor: doctor._id,
    queueDate,
    status: { $in: ['Waiting', 'Checked-in', 'In consultation'] },
  })
    .populate({
      path: 'patient',
      select: 'mrn age gender bloodGroup allergies',
      populate: { path: 'user', select: 'name phone' },
    })
    .populate('appointment', 'timeSlot visitType reason status')
    .sort({ position: 1 });

  res.json({ success: true, count: items.length, queue: items });
});

// GET /api/queue (Receptionist, Admin - paginated)
export const listAllQueues = asyncHandler(async (req, res) => {
  const { doctorId, departmentId, date, status } = req.query;
  const { page, limit, skip } = parsePagination(req.query, 50, 100);
  const filter = {};
  if (doctorId) filter.doctor = doctorId;
  if (departmentId) filter.department = departmentId;
  if (date) filter.queueDate = date;
  if (status) filter.status = status;

  const [items, total] = await Promise.all([
    Queue.find(filter)
      .populate({ path: 'patient', select: 'mrn', populate: { path: 'user', select: 'name phone' } })
      .populate({ path: 'doctor', select: 'roomNumber availabilityStatus delayMinutes', populate: { path: 'user', select: 'name' } })
      .populate('department', 'name code')
      .populate('appointment', 'timeSlot visitType status')
      .sort({ queueDate: -1, position: 1 })
      .skip(skip)
      .limit(limit),
    Queue.countDocuments(filter),
  ]);

  res.json({
    success: true,
    count: items.length,
    pagination: buildPaginationMeta(total, page, limit),
    queue: items,
  });
});

// POST /api/queue/generate-token (Receptionist, Admin)
export const generateTokenForAppointment = asyncHandler(async (req, res) => {
  const { appointmentId, priority = 'Normal' } = req.body;
  const appointment = await Appointment.findById(appointmentId).populate('department');
  if (!appointment) throw new ApiError(404, 'Appointment not found.');

  const doctor = await Doctor.findById(appointment.doctor);
  if (!doctor) throw new ApiError(404, 'Assigned doctor not found.');

  if (!appointment.tokenNumber) {
    appointment.tokenNumber = await generateTokenNumber(appointment.department?.code || 'GEN', appointment.date);
  }
  if (appointment.status === 'Confirmed') {
    appointment.status = 'Checked-In';
    appointment.checkedInAt = new Date();
  }
  appointment.priority = ['Normal', 'Urgent', 'Emergency'].includes(priority) ? priority : 'Normal';
  await appointment.save();

  const queueEntry = await enqueueAppointment({
    appointment,
    doctor,
    priority: appointment.priority,
    initialStatus: 'Checked-in',
  });

  await recordAuditLog({
    req,
    action: 'QUEUE_TOKEN_GENERATED',
    resourceType: 'Queue',
    resourceId: queueEntry._id,
    details: { tokenNumber: appointment.tokenNumber, priority: appointment.priority },
  });

  res.status(201).json({ success: true, tokenNumber: appointment.tokenNumber, queueEntry });
});

// PATCH /api/queue/:id (Receptionist, Doctor, Admin — strictly never patients)
export const updateQueueEntry = asyncHandler(async (req, res) => {
  const { status, priority } = req.body;
  const entry = await Queue.findById(req.params.id);
  if (!entry) throw new ApiError(404, 'Queue entry not found.');

  if (req.user.role === 'doctor') {
    const doctor = await Doctor.findOne({ user: req.user._id });
    if (!doctor || !entry.doctor.equals(doctor._id)) {
      throw new ApiError(403, 'You can only manage your own clinic queue.');
    }
  }

  if (priority && !['receptionist', 'doctor', 'admin'].includes(req.user.role)) {
    throw new ApiError(403, 'Unauthorized priority escalation.');
  }

  if (status) entry.status = status;
  if (priority) entry.priority = priority;
  if (status === 'In consultation') entry.calledAt = new Date();
  await entry.save();

  // Keep linked Appointment status synchronized
  const aptStatusMap = {
    Waiting: 'Confirmed',
    'Checked-in': 'Checked-In',
    'In consultation': 'In Consultation',
    Completed: 'Completed',
    'No-show': 'No-Show',
    Cancelled: 'Cancelled',
  };
  if (status && aptStatusMap[status]) {
    await Appointment.findByIdAndUpdate(entry.appointment, {
      status: aptStatusMap[status],
      ...(priority ? { priority } : {}),
    });
  } else if (priority) {
    await Appointment.findByIdAndUpdate(entry.appointment, { priority });
  }

  await recalculateDoctorQueue(entry.doctor, entry.queueDate);

  await recordAuditLog({
    req,
    action: 'QUEUE_ENTRY_UPDATED',
    resourceType: 'Queue',
    resourceId: entry._id,
    details: { status: entry.status, priority: entry.priority },
  });

  res.json({ success: true, queueEntry: entry });
});
