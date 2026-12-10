import Appointment from '../models/Appointment.js';
import Patient from '../models/Patient.js';
import Doctor from '../models/Doctor.js';
import Queue from '../models/Queue.js';
import RescheduleOffer from '../models/RescheduleOffer.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { runInTransaction } from '../utils/transaction.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { enqueueAppointment, generateTokenNumber, recalculateDoctorQueue } from '../services/queueService.js';
import { sendNotification } from '../services/notificationService.js';
import { emitToRoles, emitToUser } from '../services/realtimeService.js';
import { recordAuditLog } from '../services/auditService.js';
import { triggerWaitlistOffersForCancelledSlot } from '../services/waitlistService.js';
import { detectAndOfferSmartReschedule, respondToRescheduleOffer } from '../services/rescheduleService.js';
import { generateAppointmentQrCode, verifyAppointmentQrPayload } from '../services/qrService.js';

function validateDateAndDoctorSchedule(doctor, date, timeSlot, visitType) {
  const todayStr = new Date().toISOString().slice(0, 10);
  if (date < todayStr) {
    throw new ApiError(400, 'Cannot book an appointment in the past.');
  }

  if (doctor.availabilityStatus === 'Offline') {
    throw new ApiError(400, 'Selected doctor is currently offline and not accepting appointments.');
  }

  const dayOfWeek = new Date(`${date}T12:00:00Z`).getUTCDay();
  const workingDays = doctor.workingDays || [1, 2, 3, 4, 5, 6];
  if (!workingDays.includes(dayOfWeek)) {
    throw new ApiError(400, 'Selected date falls outside the doctor’s working schedule.');
  }

  if (visitType === 'Scheduled' && doctor.slots?.length > 0 && !doctor.slots.includes(timeSlot)) {
    throw new ApiError(400, 'Requested time slot is outside the doctor’s available slots.');
  }
}

// POST /api/appointments (Patient books for self; Receptionist/Admin books or creates Walk-In/Emergency)
export const createAppointment = asyncHandler(async (req, res) => {
  const { patientId, doctorId, date, timeSlot, reason, visitType = 'Scheduled', priority = 'Normal' } = req.body;

  // Enforce strict triage security: ordinary patients can NEVER escalate priority or book Walk-In/Emergency
  if (req.user.role === 'patient') {
    if (priority !== 'Normal') {
      throw new ApiError(403, 'Emergency or Urgent priority can only be assigned by authorized clinical staff.');
    }
    if (visitType !== 'Scheduled') {
      throw new ApiError(403, 'Walk-in or Emergency visits must be registered by Reception or clinical staff.');
    }
  }

  const resolvedPriority = ['Emergency', 'Urgent', 'Normal'].includes(priority) ? priority : 'Normal';

  let patient;
  if (req.user.role === 'patient') {
    patient = await Patient.findOne({ user: req.user._id });
    if (!patient) throw new ApiError(404, 'Patient profile not found.');
  } else {
    if (!patientId) throw new ApiError(400, 'patientId is required when booking on behalf of a patient.');
    patient = await Patient.findById(patientId);
    if (!patient) throw new ApiError(404, 'Patient record not found.');
  }

  const doctor = await Doctor.findById(doctorId).populate('department').populate('user', 'name');
  if (!doctor) throw new ApiError(404, 'Doctor not found.');

  validateDateAndDoctorSchedule(doctor, date, timeSlot, visitType);

  const { appointment, queueEntry } = await runInTransaction(async (session) => {
    if (visitType === 'Scheduled') {
      const slotTaken = await Appointment.exists({
        doctor: doctor._id,
        date,
        timeSlot,
        visitType: 'Scheduled',
        status: { $in: ['Confirmed', 'Checked-In', 'In Consultation'] },
      }).session(session);
      if (slotTaken) {
        throw new ApiError(409, 'This appointment slot is already reserved.');
      }
    }

    const patientConflict = await Appointment.exists({
      patient: patient._id,
      date,
      timeSlot,
      status: { $in: ['Confirmed', 'Checked-In', 'In Consultation'] },
    }).session(session);
    if (patientConflict) {
      throw new ApiError(409, 'Patient already has an active appointment at this date and time.');
    }

    const tokenNumber = await generateTokenNumber(doctor.department?.code || 'GEN', date, session);
    const isImmediateQueue = visitType === 'Walk-In' || visitType === 'Emergency';

    const created = await Appointment.create(
      [
        {
          tokenNumber,
          patient: patient._id,
          doctor: doctor._id,
          department: doctor.department._id,
          bookedBy: req.user._id,
          date,
          timeSlot,
          visitType,
          priority: resolvedPriority,
          reason: reason || 'Outpatient consultation',
          status: isImmediateQueue ? 'Checked-In' : 'Confirmed',
          ...(isImmediateQueue ? { checkedInAt: new Date() } : {}),
        },
      ],
      session ? { session } : undefined
    );

    const aptDoc = created[0];
    const qEntry = await enqueueAppointment({
      appointment: aptDoc,
      doctor,
      priority: resolvedPriority,
      initialStatus: isImmediateQueue ? 'Checked-in' : 'Waiting',
      session,
    });

    return { appointment: aptDoc, queueEntry: qEntry };
  });

  await sendNotification({
    recipientUserId: patient.user,
    title: `Appointment ${appointment.status} · ${appointment.tokenNumber}`,
    message: `${doctor.user?.name || 'Doctor'} (${doctor.department?.name}) on ${date} at ${timeSlot} (${doctor.roomNumber}).`,
    type: 'appointment',
    relatedAppointment: appointment._id,
  });

  emitToRoles(['receptionist', 'admin'], 'appointment:status_changed', {
    appointmentId: appointment._id.toString(),
    status: appointment.status,
    tokenNumber: appointment.tokenNumber,
  });

  await recordAuditLog({
    req,
    action: visitType === 'Scheduled' ? 'APPOINTMENT_BOOKED' : 'APPOINTMENT_WALKIN_CREATED',
    resourceType: 'Appointment',
    resourceId: appointment._id,
    details: { tokenNumber: appointment.tokenNumber, visitType, priority: resolvedPriority, date, timeSlot },
  });

  const populated = await Appointment.findById(appointment._id)
    .populate({ path: 'patient', populate: { path: 'user', select: 'name email phone' } })
    .populate({ path: 'doctor', populate: { path: 'user', select: 'name email' } })
    .populate('department', 'name code floor');

  res.status(201).json({
    success: true,
    appointment: populated,
    queueEntry,
  });
});

// GET /api/appointments (Role-scoped, paginated)
export const listAppointments = asyncHandler(async (req, res) => {
  const { status, date, doctorId, scope } = req.query;
  const { page, limit, skip } = parsePagination(req.query, 50, 100);
  const filter = {};

  if (status) filter.status = status;
  if (date) filter.date = date;

  if (scope === 'upcoming') {
    filter.status = { $in: ['Confirmed', 'Checked-In', 'In Consultation'] };
  } else if (scope === 'history') {
    filter.status = { $in: ['Completed', 'Cancelled', 'No-Show'] };
  }

  if (req.user.role === 'patient') {
    const patient = await Patient.findOne({ user: req.user._id });
    if (!patient) return res.json({ success: true, count: 0, pagination: buildPaginationMeta(0, page, limit), appointments: [] });
    filter.patient = patient._id;
  } else if (req.user.role === 'doctor') {
    const doctor = await Doctor.findOne({ user: req.user._id });
    if (!doctor) return res.json({ success: true, count: 0, pagination: buildPaginationMeta(0, page, limit), appointments: [] });
    filter.doctor = doctor._id;
  } else if (doctorId) {
    filter.doctor = doctorId;
  }

  const [appointments, total] = await Promise.all([
    Appointment.find(filter)
      .populate({ path: 'patient', populate: { path: 'user', select: 'name email phone' } })
      .populate({ path: 'doctor', populate: { path: 'user', select: 'name email' } })
      .populate('department', 'name code floor')
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Appointment.countDocuments(filter),
  ]);

  res.json({
    success: true,
    count: appointments.length,
    pagination: buildPaginationMeta(total, page, limit),
    appointments,
  });
});

// PATCH /api/appointments/:id/cancel (Patient own or Receptionist/Admin)
export const cancelAppointment = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id).populate('patient');
  if (!appointment) throw new ApiError(404, 'Appointment not found.');

  if (req.user.role === 'patient' && !appointment.patient.user.equals(req.user._id)) {
    throw new ApiError(403, 'You can only cancel your own appointments.');
  }

  if (['Completed', 'Cancelled'].includes(appointment.status)) {
    throw new ApiError(400, `Cannot cancel an appointment that is already ${appointment.status}.`);
  }

  appointment.status = 'Cancelled';
  appointment.cancelledAt = new Date();
  appointment.cancelReason = req.body.cancelReason || 'Cancelled by request';
  appointment.queuePosition = null;
  appointment.estimatedWaitMinutes = 0;
  await appointment.save();

  await Queue.findOneAndUpdate(
    { appointment: appointment._id },
    { status: 'Cancelled', estimatedWaitMinutes: 0 }
  );
  await recalculateDoctorQueue(appointment.doctor, appointment.date);

  // Trigger smart waiting list offers for the newly opened slot
  await triggerWaitlistOffersForCancelledSlot(appointment);

  await sendNotification({
    recipientUserId: appointment.patient.user,
    title: `Appointment Cancelled · ${appointment.tokenNumber}`,
    message: `Your appointment on ${appointment.date} at ${appointment.timeSlot} has been cancelled.`,
    type: 'appointment',
    relatedAppointment: appointment._id,
  });

  emitToUser(appointment.patient.user, 'appointment:status_changed', {
    appointmentId: appointment._id.toString(),
    status: 'Cancelled',
  });

  await recordAuditLog({
    req,
    action: 'APPOINTMENT_CANCELLED',
    resourceType: 'Appointment',
    resourceId: appointment._id,
    details: { reason: appointment.cancelReason },
  });

  res.json({ success: true, appointment });
});

// PATCH /api/appointments/:id/reschedule (Patient own or Receptionist/Admin)
export const rescheduleAppointment = asyncHandler(async (req, res) => {
  const { date, timeSlot } = req.body;
  const appointment = await Appointment.findById(req.params.id).populate('patient');
  if (!appointment) throw new ApiError(404, 'Appointment not found.');

  if (req.user.role === 'patient' && !appointment.patient.user.equals(req.user._id)) {
    throw new ApiError(403, 'You can only reschedule your own appointments.');
  }

  if (['Completed', 'Cancelled', 'In Consultation'].includes(appointment.status)) {
    throw new ApiError(400, `Cannot reschedule an appointment in status ${appointment.status}.`);
  }

  const doctor = await Doctor.findById(appointment.doctor);
  if (!doctor) throw new ApiError(404, 'Assigned doctor not found.');
  validateDateAndDoctorSchedule(doctor, date, timeSlot, appointment.visitType);

  const oldDate = appointment.date;

  await runInTransaction(async (session) => {
    const slotConflict = await Appointment.exists({
      _id: { $ne: appointment._id },
      doctor: appointment.doctor,
      date,
      timeSlot,
      visitType: 'Scheduled',
      status: { $in: ['Confirmed', 'Checked-In', 'In Consultation'] },
    }).session(session);
    if (slotConflict) {
      throw new ApiError(409, 'Requested time slot is already booked.');
    }

    const patientConflict = await Appointment.exists({
      _id: { $ne: appointment._id },
      patient: appointment.patient._id,
      date,
      timeSlot,
      status: { $in: ['Confirmed', 'Checked-In', 'In Consultation'] },
    }).session(session);
    if (patientConflict) {
      throw new ApiError(409, 'Patient already has another appointment at that date and time.');
    }

    appointment.date = date;
    appointment.timeSlot = timeSlot;
    appointment.status = 'Confirmed';
    await appointment.save(session ? { session } : undefined);

    await Queue.findOneAndUpdate(
      { appointment: appointment._id },
      { queueDate: date, status: 'Waiting' },
      session ? { session } : undefined
    );
  });

  if (oldDate !== date) {
    await recalculateDoctorQueue(appointment.doctor, oldDate);
  }
  await recalculateDoctorQueue(appointment.doctor, date);

  await sendNotification({
    recipientUserId: appointment.patient.user,
    title: `Appointment Rescheduled · ${appointment.tokenNumber}`,
    message: `Updated to ${date} at ${timeSlot}.`,
    type: 'appointment',
    relatedAppointment: appointment._id,
  });

  await recordAuditLog({
    req,
    action: 'APPOINTMENT_RESCHEDULED',
    resourceType: 'Appointment',
    resourceId: appointment._id,
    details: { date, timeSlot },
  });

  res.json({ success: true, appointment });
});

// PATCH /api/appointments/:id/check-in (Receptionist, Admin)
export const checkInAppointment = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id).populate('patient');
  if (!appointment) throw new ApiError(404, 'Appointment not found.');

  if (appointment.status !== 'Confirmed') {
    throw new ApiError(400, `Only Confirmed appointments can be checked in (current: ${appointment.status}).`);
  }

  const doctor = await Doctor.findById(appointment.doctor);
  if (!doctor) throw new ApiError(404, 'Assigned doctor not found.');

  const priority = ['Normal', 'Urgent', 'Emergency'].includes(req.body.priority)
    ? req.body.priority
    : appointment.priority || 'Normal';

  appointment.status = 'Checked-In';
  appointment.priority = priority;
  appointment.checkedInAt = new Date();
  await appointment.save();

  const queueEntry = await enqueueAppointment({
    appointment,
    doctor,
    priority,
    initialStatus: 'Checked-in',
  });

  await sendNotification({
    recipientUserId: appointment.patient.user,
    title: `Check-In Confirmed · ${appointment.tokenNumber}`,
    message: `You are #${queueEntry.position} in queue for ${doctor.roomNumber}. Approximate wait: ~${queueEntry.estimatedWaitMinutes} mins.`,
    type: 'queue',
    relatedAppointment: appointment._id,
  });

  await recordAuditLog({
    req,
    action: 'PATIENT_CHECKED_IN',
    resourceType: 'Appointment',
    resourceId: appointment._id,
    details: { tokenNumber: appointment.tokenNumber, position: queueEntry.position, priority },
  });

  res.json({ success: true, appointment, queueEntry });
});

// PATCH /api/appointments/:id/status (Doctor for assigned, or Receptionist/Admin)
export const updateConsultationStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const appointment = await Appointment.findById(req.params.id).populate('patient');
  if (!appointment) throw new ApiError(404, 'Appointment not found.');

  const doctor = await Doctor.findById(appointment.doctor);
  if (!doctor) throw new ApiError(404, 'Doctor not found.');

  if (req.user.role === 'doctor' && !doctor.user.equals(req.user._id)) {
    throw new ApiError(403, 'You can only update consultations assigned to you.');
  }

  if (req.user.role === 'doctor' && !['In Consultation', 'Completed', 'No-Show'].includes(status)) {
    throw new ApiError(403, 'Doctors can update status to In Consultation, Completed, or No-Show.');
  }

  appointment.status = status;
  if (status === 'In Consultation') {
    appointment.startedAt = new Date();
    appointment.queuePosition = 0;
    appointment.estimatedWaitMinutes = 0;
    doctor.availabilityStatus = 'In Consultation';
    await doctor.save();

    await Queue.findOneAndUpdate(
      { appointment: appointment._id },
      { status: 'In consultation', position: 0, estimatedWaitMinutes: 0, calledAt: new Date() }
    );

    emitToUser(appointment.patient.user, 'consultation:started', {
      appointmentId: appointment._id.toString(),
      tokenNumber: appointment.tokenNumber,
      roomNumber: doctor.roomNumber,
    });

    await sendNotification({
      recipientUserId: appointment.patient.user,
      title: `Consultation Started · ${appointment.tokenNumber}`,
      message: `Please proceed into ${doctor.roomNumber}. Your consultation is now active.`,
      type: 'queue',
      relatedAppointment: appointment._id,
    });
  } else if (status === 'Completed') {
    appointment.completedAt = new Date();
    appointment.queuePosition = null;
    appointment.estimatedWaitMinutes = 0;

    // Update historical rolling average consultation duration
    if (appointment.startedAt) {
      const actualMins = (appointment.completedAt.getTime() - new Date(appointment.startedAt).getTime()) / 60000;
      if (actualMins >= 3 && actualMins <= 120) {
        const prevCount = doctor.completedConsultationsCount || 0;
        const nextAvg = Math.round(
          ((doctor.avgConsultMinutes || 15) * Math.max(1, prevCount) + actualMins) / (Math.max(1, prevCount) + 1)
        );
        doctor.avgConsultMinutes = nextAvg;
        doctor.completedConsultationsCount = prevCount + 1;
      }
    }

    doctor.availabilityStatus = 'Available';
    await doctor.save();

    await Patient.findByIdAndUpdate(appointment.patient._id, { lastVisitAt: new Date() });
    await Queue.findOneAndUpdate(
      { appointment: appointment._id },
      { status: 'Completed', estimatedWaitMinutes: 0 }
    );

    emitToUser(appointment.patient.user, 'consultation:completed', {
      appointmentId: appointment._id.toString(),
      tokenNumber: appointment.tokenNumber,
    });

    await sendNotification({
      recipientUserId: appointment.patient.user,
      title: `Consultation Completed · ${appointment.tokenNumber}`,
      message: `Your visit in ${doctor.roomNumber} has been marked completed. Thank you for visiting MediQueue.`,
      type: 'appointment',
      relatedAppointment: appointment._id,
    });
  } else if (status === 'No-Show') {
    appointment.queuePosition = null;
    appointment.estimatedWaitMinutes = 0;
    await Queue.findOneAndUpdate(
      { appointment: appointment._id },
      { status: 'No-show', estimatedWaitMinutes: 0 }
    );
  } else if (status === 'Cancelled') {
    appointment.cancelledAt = new Date();
    appointment.queuePosition = null;
    appointment.estimatedWaitMinutes = 0;
    await Queue.findOneAndUpdate(
      { appointment: appointment._id },
      { status: 'Cancelled', estimatedWaitMinutes: 0 }
    );
  }

  await appointment.save();
  await recalculateDoctorQueue(doctor._id, appointment.date);

  await recordAuditLog({
    req,
    action: 'CONSULTATION_STATUS_UPDATED',
    resourceType: 'Appointment',
    resourceId: appointment._id,
    details: { status },
  });

  res.json({ success: true, appointment });
});

// GET /api/appointments/:id/qr (Patient own or Receptionist/Admin)
export const getAppointmentQr = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id).populate('patient');
  if (!appointment) throw new ApiError(404, 'Appointment not found.');

  if (req.user.role === 'patient' && !appointment.patient.user.equals(req.user._id)) {
    throw new ApiError(403, 'You can only access QR codes for your own appointments.');
  }

  const qr = await generateAppointmentQrCode(appointment);
  res.json({ success: true, tokenNumber: appointment.tokenNumber, ...qr });
});

// POST /api/appointments/qr-check-in (Receptionist / Admin only)
export const checkInViaQr = asyncHandler(async (req, res) => {
  const { qrPayload, priority = 'Normal' } = req.body;
  const verified = verifyAppointmentQrPayload(qrPayload);

  const appointment = await Appointment.findById(verified.appointmentId)
    .populate({ path: 'patient', populate: { path: 'user', select: 'name' } })
    .populate('department', 'name code');

  if (!appointment) throw new ApiError(404, 'Appointment not found.');
  if (appointment.tokenNumber !== verified.tokenNumber) {
    throw new ApiError(400, 'QR token mismatch.');
  }

  if (appointment.status === 'Checked-In' || appointment.status === 'In Consultation') {
    return res.json({ success: true, alreadyCheckedIn: true, appointment });
  }

  if (appointment.status !== 'Confirmed') {
    throw new ApiError(400, `Cannot check in an appointment with status ${appointment.status}.`);
  }

  const doctor = await Doctor.findById(appointment.doctor);
  if (!doctor) throw new ApiError(404, 'Assigned doctor not found.');

  appointment.status = 'Checked-In';
  appointment.checkedInAt = new Date();
  await appointment.save();

  const queueEntry = await enqueueAppointment({
    appointment,
    doctor,
    priority,
    initialStatus: 'Checked-in',
  });

  await sendNotification({
    recipientUserId: appointment.patient.user._id || appointment.patient.user,
    title: `QR Check-In Verified · ${appointment.tokenNumber}`,
    message: `Checked in via QR. Position #${queueEntry.position} for ${doctor.roomNumber}. Approximate wait: ~${queueEntry.estimatedWaitMinutes} mins.`,
    type: 'queue',
    relatedAppointment: appointment._id,
  });

  await recordAuditLog({
    req,
    action: 'QR_CHECKIN',
    resourceType: 'Appointment',
    resourceId: appointment._id,
    details: { tokenNumber: appointment.tokenNumber, position: queueEntry.position },
  });

  res.json({ success: true, appointment, queueEntry });
});

// POST /api/appointments/smart-reschedule/detect (Doctor / Admin)
export const triggerSmartRescheduleDetection = asyncHandler(async (req, res) => {
  let { doctorId, date, reason } = req.body;

  if (req.user.role === 'doctor') {
    const doc = await Doctor.findOne({ user: req.user._id });
    if (!doc) throw new ApiError(404, 'Doctor profile not found.');
    doctorId = doc._id;
  }

  const result = await detectAndOfferSmartReschedule({ doctorId, date, reason });

  await recordAuditLog({
    req,
    action: 'SMART_RESCHEDULE_DETECTED',
    resourceType: 'Doctor',
    resourceId: doctorId,
    details: { date, affectedCount: result.affectedCount },
  });

  res.json({ success: true, ...result });
});

// GET /api/appointments/reschedule-offers/my (Patient)
export const getMyRescheduleOffers = asyncHandler(async (req, res) => {
  const patient = await Patient.findOne({ user: req.user._id });
  if (!patient) return res.json({ success: true, offers: [] });

  const offers = await RescheduleOffer.find({
    patient: patient._id,
    status: 'Pending',
  })
    .populate('appointment', 'tokenNumber date timeSlot')
    .populate({ path: 'originalDoctor', populate: { path: 'user', select: 'name' } })
    .sort({ createdAt: -1 });

  res.json({ success: true, offers });
});

// POST /api/appointments/reschedule-offers/:offerId/respond (Patient confirms or declines)
export const respondRescheduleOffer = asyncHandler(async (req, res) => {
  const patient = await Patient.findOne({ user: req.user._id });
  if (!patient) throw new ApiError(404, 'Patient profile not found.');

  const { decision, optionIndex = 0 } = req.body;
  const result = await respondToRescheduleOffer({
    offerId: req.params.offerId,
    patientId: patient._id,
    decision,
    optionIndex: Number(optionIndex),
  });

  await recordAuditLog({
    req,
    action: 'SMART_RESCHEDULE_RESPONDED',
    resourceType: 'RescheduleOffer',
    resourceId: req.params.offerId,
    details: { decision },
  });

  res.json({ success: true, ...result });
});
