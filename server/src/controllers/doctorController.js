import Doctor from '../models/Doctor.js';
import User from '../models/User.js';
import Department from '../models/Department.js';
import Appointment from '../models/Appointment.js';
import Queue from '../models/Queue.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { recalculateDoctorQueue } from '../services/queueService.js';
import { sendNotification } from '../services/notificationService.js';
import { emitToRoles } from '../services/realtimeService.js';
import { recordAuditLog } from '../services/auditService.js';

function getNextAvailableDates(workingDays = [1, 2, 3, 4, 5, 6], daysAhead = 14) {
  const dates = [];
  const cursor = new Date();
  for (let i = 0; i < daysAhead; i += 1) {
    const d = new Date(cursor);
    d.setDate(cursor.getDate() + i);
    if (workingDays.includes(d.getDay())) {
      dates.push(d.toISOString().slice(0, 10));
    }
  }
  return dates;
}

// GET /api/doctors (Public)
export const listDoctors = asyncHandler(async (req, res) => {
  const { department, status, q, date } = req.query;
  const filter = {};
  if (department) filter.department = department;
  if (status) filter.availabilityStatus = status;

  const doctors = await Doctor.find(filter)
    .populate('user', 'name email phone avatarUrl isActive')
    .populate('department', 'name code floor wing')
    .sort({ createdAt: -1 });

  let result = doctors.filter((doc) => doc.user?.isActive !== false);

  if (q) {
    const needle = q.toLowerCase();
    result = result.filter(
      (doc) =>
        doc.user?.name?.toLowerCase().includes(needle) ||
        doc.specialty?.toLowerCase().includes(needle) ||
        doc.department?.name?.toLowerCase().includes(needle)
    );
  }

  const targetDate = date || new Date().toISOString().slice(0, 10);
  const booked = await Appointment.find({
    date: targetDate,
    status: { $nin: ['Cancelled', 'No-Show'] },
  }).select('doctor timeSlot');

  const bookedMap = new Map();
  for (const apt of booked) {
    const key = apt.doctor.toString();
    if (!bookedMap.has(key)) bookedMap.set(key, []);
    bookedMap.get(key).push(apt.timeSlot);
  }

  result = result.map((doc) => {
    const bookedSlots = bookedMap.get(doc._id.toString()) || [];
    const availableSlots = (doc.slots || []).filter((s) => !bookedSlots.includes(s));
    return {
      ...doc.toJSON(),
      bookedSlots,
      availableSlots,
      availableDates: getNextAvailableDates(doc.workingDays),
    };
  });

  res.json({ success: true, count: result.length, doctors: result });
});

// GET /api/doctors/:id (Public)
export const getDoctorById = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id)
    .populate('user', 'name email phone avatarUrl')
    .populate('department', 'name code floor wing');
  if (!doctor) throw new ApiError(404, 'Doctor not found.');
  res.json({
    success: true,
    doctor: {
      ...doctor.toJSON(),
      availableDates: getNextAvailableDates(doctor.workingDays),
    },
  });
});

// GET /api/doctors/:id/slots?date=YYYY-MM-DD (Public)
export const getDoctorAvailableSlots = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id)
    .populate('user', 'name')
    .populate('department', 'name code');
  if (!doctor) throw new ApiError(404, 'Doctor not found.');

  const date = req.query.date || new Date().toISOString().slice(0, 10);
  const dayOfWeek = new Date(`${date}T12:00:00Z`).getUTCDay();
  const isWorkingDay = (doctor.workingDays || [1, 2, 3, 4, 5, 6]).includes(dayOfWeek);

  const booked = await Appointment.find({
    doctor: doctor._id,
    date,
    status: { $nin: ['Cancelled', 'No-Show'] },
  }).select('timeSlot');

  const bookedSlots = booked.map((b) => b.timeSlot);
  const availableSlots =
    isWorkingDay && doctor.availabilityStatus !== 'Offline'
      ? (doctor.slots || []).filter((s) => !bookedSlots.includes(s))
      : [];

  res.json({
    success: true,
    doctorId: doctor._id,
    date,
    isWorkingDay,
    availabilityStatus: doctor.availabilityStatus,
    availableDates: getNextAvailableDates(doctor.workingDays),
    allSlots: doctor.slots || [],
    bookedSlots,
    availableSlots,
  });
});

// POST /api/doctors (Admin only)
export const createDoctor = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    phone,
    departmentId,
    specialty,
    licenseNumber,
    experienceYears,
    roomNumber,
    consultationFee,
    bio,
    slots,
    workingDays,
  } = req.body;

  const dept = await Department.findById(departmentId);
  if (!dept) throw new ApiError(404, 'Target department not found.');

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw new ApiError(409, 'Email is already registered.');

  const user = await User.create({
    name,
    email,
    password,
    role: 'doctor',
    phone: phone || '',
  });

  const doctor = await Doctor.create({
    user: user._id,
    department: dept._id,
    specialty,
    licenseNumber: licenseNumber || '',
    experienceYears: Number(experienceYears) || 1,
    roomNumber,
    consultationFee: Number(consultationFee) || 120,
    bio: bio || '',
    ...(Array.isArray(slots) && slots.length > 0 ? { slots } : {}),
    ...(Array.isArray(workingDays) && workingDays.length > 0 ? { workingDays } : {}),
  });

  await recordAuditLog({
    req,
    action: 'ADMIN_DOCTOR_CREATE',
    resourceType: 'Doctor',
    resourceId: doctor._id,
    details: { department: dept.name, roomNumber },
  });

  res.status(201).json({
    success: true,
    doctor: await doctor.populate([
      { path: 'user', select: 'name email phone' },
      { path: 'department', select: 'name code floor' },
    ]),
  });
});

// PATCH /api/doctors/me/availability (Doctor only)
export const updateMyAvailability = asyncHandler(async (req, res) => {
  const { availabilityStatus, workingHours, slots, workingDays } = req.body;
  const doctor = await Doctor.findOne({ user: req.user._id });
  if (!doctor) throw new ApiError(404, 'Doctor profile not found.');

  if (availabilityStatus) doctor.availabilityStatus = availabilityStatus;
  if (workingHours) doctor.workingHours = workingHours;
  if (Array.isArray(slots)) doctor.slots = slots;
  if (Array.isArray(workingDays)) doctor.workingDays = workingDays;

  await doctor.save();

  const today = new Date().toISOString().slice(0, 10);
  await recalculateDoctorQueue(doctor._id, today);

  emitToRoles(['receptionist', 'admin'], 'doctor:availability_changed', {
    doctorId: doctor._id.toString(),
    availabilityStatus: doctor.availabilityStatus,
  });

  await recordAuditLog({
    req,
    action: 'DOCTOR_AVAILABILITY_UPDATE',
    resourceType: 'Doctor',
    resourceId: doctor._id,
    details: { availabilityStatus: doctor.availabilityStatus },
  });

  res.json({ success: true, doctor });
});

// POST /api/doctors/me/breaks (Doctor only)
export const addDoctorBreak = asyncHandler(async (req, res) => {
  const { label, start, end } = req.body;
  const doctor = await Doctor.findOne({ user: req.user._id });
  if (!doctor) throw new ApiError(404, 'Doctor profile not found.');

  doctor.breaks.push({ label, start, end, isActive: false });
  await doctor.save();

  res.status(201).json({ success: true, breaks: doctor.breaks });
});

// PATCH /api/doctors/me/breaks/:breakId (Doctor only)
export const toggleDoctorBreak = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ user: req.user._id });
  if (!doctor) throw new ApiError(404, 'Doctor profile not found.');

  const brk = doctor.breaks.id(req.params.breakId);
  if (!brk) throw new ApiError(404, 'Break window not found.');

  brk.isActive = !brk.isActive;
  doctor.availabilityStatus = brk.isActive ? 'On Break' : 'Available';
  await doctor.save();

  const today = new Date().toISOString().slice(0, 10);
  await recalculateDoctorQueue(doctor._id, today);

  emitToRoles(['receptionist', 'admin'], 'doctor:availability_changed', {
    doctorId: doctor._id.toString(),
    availabilityStatus: doctor.availabilityStatus,
  });

  res.json({ success: true, doctor });
});

// POST /api/doctors/me/delay (Doctor only)
export const reportDelay = asyncHandler(async (req, res) => {
  const { delayMinutes, delayReason } = req.body;
  const doctor = await Doctor.findOne({ user: req.user._id }).populate('user', 'name');
  if (!doctor) throw new ApiError(404, 'Doctor profile not found.');

  doctor.delayMinutes = Number(delayMinutes);
  doctor.delayReason = delayReason || '';
  await doctor.save();

  const today = new Date().toISOString().slice(0, 10);
  await recalculateDoctorQueue(doctor._id, today);

  const queued = await Queue.find({
    doctor: doctor._id,
    queueDate: today,
    status: { $in: ['Waiting', 'Checked-in'] },
  }).populate({ path: 'patient', select: 'user' });

  for (const qItem of queued) {
    if (qItem.patient?.user) {
      await sendNotification({
        recipientUserId: qItem.patient.user,
        title: `Schedule Delay Alert (+${doctor.delayMinutes} mins)`,
        message: `${doctor.user?.name || 'Your doctor'} reported a delay${delayReason ? `: ${delayReason}` : '.'}`,
        type: 'delay',
        relatedAppointment: qItem.appointment,
      });
    }
  }

  emitToRoles(['receptionist', 'admin'], 'doctor:delay', {
    doctorId: doctor._id.toString(),
    delayMinutes: doctor.delayMinutes,
    delayReason: doctor.delayReason,
  });

  await recordAuditLog({
    req,
    action: 'DOCTOR_DELAY_REPORT',
    resourceType: 'Doctor',
    resourceId: doctor._id,
    details: { delayMinutes: doctor.delayMinutes, delayReason },
  });

  res.json({ success: true, doctor, notifiedPatients: queued.length });
});

// PATCH /api/doctors/:id (Admin only)
export const updateDoctorByAdmin = asyncHandler(async (req, res) => {
  const allowed = [
    'department',
    'specialty',
    'roomNumber',
    'consultationFee',
    'bio',
    'avgConsultMinutes',
    'availabilityStatus',
    'workingDays',
    'slots',
  ];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  const doctor = await Doctor.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  })
    .populate('user', 'name email phone')
    .populate('department', 'name code');

  if (!doctor) throw new ApiError(404, 'Doctor not found.');
  res.json({ success: true, doctor });
});
