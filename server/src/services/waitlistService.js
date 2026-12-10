import Appointment from '../models/Appointment.js';
import Doctor from '../models/Doctor.js';
import WaitlistEntry from '../models/WaitlistEntry.js';
import ApiError from '../utils/ApiError.js';
import { runInTransaction } from '../utils/transaction.js';
import { enqueueAppointment, generateTokenNumber } from './queueService.js';
import { sendNotification } from './notificationService.js';
import { emitToUser } from './realtimeService.js';

/**
 * When an appointment is cancelled, finds eligible active waitlist entries
 * and sends time-limited slot offers without auto-assigning.
 */
export async function triggerWaitlistOffersForCancelledSlot(cancelledAppointment) {
  if (!cancelledAppointment) return [];

  const eligible = await WaitlistEntry.find({
    status: 'Active',
    preferredDate: cancelledAppointment.date,
    $or: [
      { doctor: cancelledAppointment.doctor },
      { department: cancelledAppointment.department },
    ],
  })
    .populate({ path: 'patient', select: 'user' })
    .sort({ createdAt: 1 })
    .limit(5);

  const matching = eligible.filter(
    (entry) =>
      entry.preferredSlots.length === 0 ||
      entry.preferredSlots.includes(cancelledAppointment.timeSlot)
  );

  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
  const offeredEntries = [];

  for (const entry of matching) {
    entry.status = 'Offered';
    entry.offeredSlot = cancelledAppointment.timeSlot;
    entry.offeredDate = cancelledAppointment.date;
    entry.sourceCancelledAppointment = cancelledAppointment._id;
    entry.offerExpiresAt = expiresAt;
    await entry.save();
    offeredEntries.push(entry);

    if (entry.patient?.user) {
      await sendNotification({
        recipientUserId: entry.patient.user,
        title: `Open Slot Available · ${cancelledAppointment.date} at ${cancelledAppointment.timeSlot}`,
        message: 'A matching appointment slot just opened up. Accept within 30 minutes before it is claimed.',
        type: 'appointment',
      });
      emitToUser(entry.patient.user, 'waitlist:offer', {
        offerId: entry._id.toString(),
        date: entry.offeredDate,
        timeSlot: entry.offeredSlot,
        expiresAt,
      });
    }
  }

  return offeredEntries;
}

/**
 * Atomically claims a waitlist offer and books the slot inside a transaction.
 * Prevents two patients from claiming the same cancelled slot.
 */
export async function acceptWaitlistOffer(offerId, patientId, actorUserId) {
  const claimed = await WaitlistEntry.findOneAndUpdate(
    {
      _id: offerId,
      patient: patientId,
      status: 'Offered',
      offerExpiresAt: { $gt: new Date() },
    },
    { $set: { status: 'Claiming' } },
    { new: true }
  );

  if (!claimed) {
    throw new ApiError(409, 'This waitlist offer is no longer available or has expired.');
  }

  try {
    const result = await runInTransaction(async (session) => {
      const slotTaken = await Appointment.exists({
        doctor: claimed.doctor,
        date: claimed.offeredDate,
        timeSlot: claimed.offeredSlot,
        visitType: 'Scheduled',
        status: { $in: ['Confirmed', 'Checked-In', 'In Consultation'] },
      }).session(session);

      if (slotTaken) {
        throw new ApiError(409, 'This slot was just claimed by another patient.');
      }

      const doctor = await Doctor.findById(claimed.doctor).populate('department').session(session);
      if (!doctor) throw new ApiError(404, 'Doctor not found.');

      const tokenNumber = await generateTokenNumber(
        doctor.department?.code || 'GEN',
        claimed.offeredDate,
        session
      );

      const created = await Appointment.create(
        [
          {
            tokenNumber,
            patient: patientId,
            doctor: doctor._id,
            department: doctor.department._id,
            bookedBy: actorUserId,
            date: claimed.offeredDate,
            timeSlot: claimed.offeredSlot,
            visitType: 'Scheduled',
            priority: 'Normal',
            reason: claimed.reason || 'Waitlist slot claim',
            status: 'Confirmed',
          },
        ],
        session ? { session } : undefined
      );

      const appointment = created[0];
      const queueEntry = await enqueueAppointment({
        appointment,
        doctor,
        priority: 'Normal',
        initialStatus: 'Waiting',
        session,
      });

      claimed.status = 'Accepted';
      await claimed.save(session ? { session } : undefined);

      // Expire competing offers for the exact same slot
      await WaitlistEntry.updateMany(
        {
          _id: { $ne: claimed._id },
          doctor: claimed.doctor,
          offeredDate: claimed.offeredDate,
          offeredSlot: claimed.offeredSlot,
          status: 'Offered',
        },
        { $set: { status: 'Active', offeredSlot: '', offeredDate: '', offerExpiresAt: null } },
        session ? { session } : undefined
      );

      return { appointment, queueEntry };
    });

    await sendNotification({
      recipientUserId: actorUserId,
      title: `Waitlist Slot Claimed · ${result.appointment.tokenNumber}`,
      message: `Confirmed for ${claimed.offeredDate} at ${claimed.offeredSlot}.`,
      type: 'appointment',
      relatedAppointment: result.appointment._id,
    });

    return result;
  } catch (err) {
    // Restore or expire waitlist state on conflict
    await WaitlistEntry.findByIdAndUpdate(claimed._id, {
      status: err.statusCode === 409 ? 'Expired' : 'Offered',
    });
    throw err;
  }
}

export async function rejectWaitlistOffer(offerId, patientId) {
  const entry = await WaitlistEntry.findOneAndUpdate(
    { _id: offerId, patient: patientId, status: 'Offered' },
    { $set: { status: 'Rejected' } },
    { new: true }
  );
  if (!entry) throw new ApiError(404, 'Waitlist offer not found.');
  return entry;
}
