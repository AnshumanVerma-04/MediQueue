import Appointment from '../models/Appointment.js';
import Counter from '../models/Counter.js';
import Doctor from '../models/Doctor.js';
import Queue from '../models/Queue.js';
import { predictWaitingTime } from './predictionService.js';
import { sendNotification } from './notificationService.js';
import { emitDoctorQueueUpdate, emitToUser } from './realtimeService.js';

const PRIORITY_WEIGHT = {
  Emergency: 3,
  Urgent: 2,
  Normal: 1,
};

const STATUS_WEIGHT = {
  'Checked-in': 2,
  Waiting: 1,
};

function parseMinutesFromTimeLabel(label = '') {
  const match = label.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const mins = Number(match[2]);
  const meridiem = match[3].toUpperCase();
  if (meridiem === 'PM' && hours !== 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;
  return hours * 60 + mins;
}

function getActiveBreakBufferMinutes(doctor) {
  if (doctor.availabilityStatus !== 'On Break') return 0;
  const activeBreak = doctor.breaks?.find((b) => b.isActive);
  if (!activeBreak) return 15;
  const startMin = parseMinutesFromTimeLabel(activeBreak.start);
  const endMin = parseMinutesFromTimeLabel(activeBreak.end);
  if (startMin !== null && endMin !== null && endMin > startMin) {
    return Math.min(45, endMin - startMin);
  }
  return 15;
}

/**
 * Generates an atomic, collision-free daily token per department and date.
 */
export async function generateTokenNumber(departmentCode = 'GEN', date, session = null) {
  const code = departmentCode.toUpperCase();
  const counterKey = `TOKEN:${code}:${date}`;
  const counter = await Counter.findOneAndUpdate(
    { key: counterKey },
    { $inc: { seq: 1 } },
    { upsert: true, new: true, setDefaultsOnInsert: true, ...(session ? { session } : {}) }
  );
  return `${code}-${String(counter.seq).padStart(3, '0')}`;
}

/**
 * Recalculates queue positions and AI-ready predicted waiting times.
 */
export async function recalculateDoctorQueue(doctorId, queueDate, session = null) {
  const doctor = await Doctor.findById(doctorId).populate('department').session(session);
  if (!doctor) return [];

  const allActive = await Queue.find({
    doctor: doctorId,
    queueDate,
    status: { $in: ['In consultation', 'Checked-in', 'Waiting'] },
  })
    .populate({ path: 'patient', select: 'user' })
    .populate('appointment', 'startedAt timeSlot status')
    .session(session);

  const inConsultationEntry = allActive.find((item) => item.status === 'In consultation');
  const waitingList = allActive
    .filter((item) => item.status === 'Checked-in' || item.status === 'Waiting')
    .sort((a, b) => {
      const pDiff = (PRIORITY_WEIGHT[b.priority] || 1) - (PRIORITY_WEIGHT[a.priority] || 1);
      if (pDiff !== 0) return pDiff;
      const sDiff = (STATUS_WEIGHT[b.status] || 0) - (STATUS_WEIGHT[a.status] || 0);
      if (sDiff !== 0) return sDiff;
      return new Date(a.createdAt) - new Date(b.createdAt);
    });

  const avgConsult = doctor.avgConsultMinutes || 15;
  const breakBuffer = getActiveBreakBufferMinutes(doctor);

  let remainingCurrentConsult = 0;
  if (inConsultationEntry?.appointment?.startedAt) {
    const elapsedMins = (Date.now() - new Date(inConsultationEntry.appointment.startedAt).getTime()) / 60000;
    remainingCurrentConsult = Math.max(2, Math.round(avgConsult - elapsedMins));
  } else if (inConsultationEntry || doctor.availabilityStatus === 'In Consultation') {
    remainingCurrentConsult = Math.ceil(avgConsult / 2);
  }

  const updated = [];
  for (let i = 0; i < waitingList.length; i += 1) {
    const item = waitingList[i];
    const nextPosition = i + 1;

    const prediction = await predictWaitingTime({
      doctor,
      department: doctor.department,
      patientsAheadCount: i,
      remainingCurrentConsultMinutes: remainingCurrentConsult,
      breakBufferMinutes: breakBuffer,
    });

    const approxEta = prediction.predictedMinutes;
    const prevPos = item.position;
    item.position = nextPosition;
    item.estimatedWaitMinutes = approxEta;
    await item.save(session ? { session } : undefined);

    await Appointment.findByIdAndUpdate(
      item.appointment._id || item.appointment,
      { queuePosition: nextPosition, estimatedWaitMinutes: approxEta },
      session ? { session } : undefined
    );

    updated.push({ item, prediction });

    const patientUserId = item.patient?.user;
    if (patientUserId) {
      emitToUser(patientUserId, 'queue:personal_update', {
        appointmentId: (item.appointment._id || item.appointment).toString(),
        tokenNumber: item.tokenNumber,
        patientsAhead: nextPosition - 1 + (inConsultationEntry ? 1 : 0),
        position: nextPosition,
        estimatedWaitMinutes: approxEta,
        prediction,
        isApproximate: true,
        queueStatus: item.status,
        currentServingToken: inConsultationEntry?.tokenNumber || null,
        doctorAvailability: doctor.availabilityStatus,
      });

      if (nextPosition <= 2 && prevPos !== nextPosition) {
        const title = nextPosition === 1
          ? `Your Turn Is Next · ${item.tokenNumber}`
          : `Turn Approaching (#${nextPosition}) · ${item.tokenNumber}`;
        const message = `Please be ready near ${doctor.roomNumber}. Predicted wait: ~${approxEta} mins (${prediction.expectedWindow.expectedStartTime}–${prediction.expectedWindow.expectedEndTime}).`;

        emitToUser(patientUserId, 'queue:turn_approaching', {
          tokenNumber: item.tokenNumber,
          position: nextPosition,
          estimatedWaitMinutes: approxEta,
          roomNumber: doctor.roomNumber,
        });

        await sendNotification({
          recipientUserId: patientUserId,
          title,
          message,
          type: 'queue',
          relatedAppointment: item.appointment._id || item.appointment,
        });
      }
    }
  }

  const anonymizedBoard = [
    ...(inConsultationEntry
      ? [
          {
            tokenNumber: inConsultationEntry.tokenNumber,
            position: 0,
            estimatedWaitMinutes: 0,
            priority: inConsultationEntry.priority,
            status: inConsultationEntry.status,
          },
        ]
      : []),
    ...updated.map(({ item }) => ({
      tokenNumber: item.tokenNumber,
      position: item.position,
      estimatedWaitMinutes: item.estimatedWaitMinutes,
      priority: item.priority,
      status: item.status,
    })),
  ];

  emitDoctorQueueUpdate({
    doctorId: doctor._id,
    departmentId: doctor.department?._id || doctor.department,
    queueDate,
    currentServingToken: inConsultationEntry?.tokenNumber || null,
    doctorAvailability: doctor.availabilityStatus,
    delayMinutes: doctor.delayMinutes,
    delayReason: doctor.delayReason,
    anonymizedBoard,
  });

  return updated.map(({ item }) => item);
}

export async function enqueueAppointment({
  appointment,
  doctor,
  priority = 'Normal',
  initialStatus = 'Waiting',
  session = null,
}) {
  const existing = await Queue.findOne({ appointment: appointment._id }).session(session);
  if (existing) {
    existing.status = initialStatus;
    existing.priority = priority;
    await existing.save(session ? { session } : undefined);
    await recalculateDoctorQueue(doctor._id, appointment.date, session);
    return Queue.findById(existing._id).session(session);
  }

  const activeCount = await Queue.countDocuments({
    doctor: doctor._id,
    queueDate: appointment.date,
    status: { $in: ['Waiting', 'Checked-in', 'In consultation'] },
  }).session(session);

  const entry = await Queue.create(
    [
      {
        appointment: appointment._id,
        doctor: doctor._id,
        department: appointment.department,
        patient: appointment.patient,
        tokenNumber: appointment.tokenNumber,
        queueDate: appointment.date,
        position: activeCount + 1,
        estimatedWaitMinutes: (activeCount + 1) * (doctor.avgConsultMinutes || 15),
        priority,
        status: initialStatus,
      },
    ],
    session ? { session } : undefined
  );

  await recalculateDoctorQueue(doctor._id, appointment.date, session);
  return Queue.findById(entry[0]._id).session(session);
}
