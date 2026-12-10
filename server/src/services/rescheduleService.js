import Appointment from '../models/Appointment.js';
import Doctor from '../models/Doctor.js';
import RescheduleOffer from '../models/RescheduleOffer.js';
import Queue from '../models/Queue.js';
import ApiError from '../utils/ApiError.js';
import { recalculateDoctorQueue } from './queueService.js';
import { sendNotification } from './notificationService.js';
import { emitToUser } from './realtimeService.js';

function getUpcomingCandidateDates(workingDays = [1, 2, 3, 4, 5, 6], startAfterDate) {
  const dates = [];
  const base = new Date(`${startAfterDate}T12:00:00Z`);
  for (let i = 1; i <= 7; i += 1) {
    const d = new Date(base);
    d.setUTCDate(base.getUTCDate() + i);
    if (workingDays.includes(d.getUTCDay())) {
      dates.push(d.toISOString().slice(0, 10));
    }
  }
  return dates;
}

async function findAlternativeOptions(doctor, affectedDate) {
  const options = [];
  const candidateDates = getUpcomingCandidateDates(doctor.workingDays, affectedDate);

  for (const candDate of candidateDates) {
    if (options.length >= 3) break;
    const booked = await Appointment.find({
      doctor: doctor._id,
      date: candDate,
      status: { $nin: ['Cancelled', 'No-Show'] },
    }).select('timeSlot');
    const takenSet = new Set(booked.map((b) => b.timeSlot));

    for (const slot of doctor.slots || []) {
      if (!takenSet.has(slot)) {
        options.push({
          doctorId: doctor._id,
          doctorName: doctor.user?.name || 'Same Doctor',
          roomNumber: doctor.roomNumber,
          date: candDate,
          timeSlot: slot,
        });
        break;
      }
    }
  }

  // Also check colleagues in same department on the original date if needed
  if (options.length < 3) {
    const peers = await Doctor.find({
      _id: { $ne: doctor._id },
      department: doctor.department,
      availabilityStatus: { $ne: 'Offline' },
    }).populate('user', 'name');

    for (const peer of peers) {
      if (options.length >= 3) break;
      const booked = await Appointment.find({
        doctor: peer._id,
        date: affectedDate,
        status: { $nin: ['Cancelled', 'No-Show'] },
      }).select('timeSlot');
      const takenSet = new Set(booked.map((b) => b.timeSlot));
      const freeSlot = (peer.slots || []).find((s) => !takenSet.has(s));
      if (freeSlot) {
        options.push({
          doctorId: peer._id,
          doctorName: peer.user?.name || 'Department Specialist',
          roomNumber: peer.roomNumber,
          date: affectedDate,
          timeSlot: freeSlot,
        });
      }
    }
  }

  return options.slice(0, 3);
}

/**
 * Detects affected appointments when a doctor is unavailable on a given date,
 * generates alternative slot recommendations, and notifies patients for confirmation.
 */
export async function detectAndOfferSmartReschedule({ doctorId, date, reason }) {
  const doctor = await Doctor.findById(doctorId).populate('user', 'name');
  if (!doctor) throw new ApiError(404, 'Doctor not found.');

  const affectedAppointments = await Appointment.find({
    doctor: doctor._id,
    date,
    status: { $in: ['Confirmed', 'Checked-In'] },
  }).populate('patient');

  const options = await findAlternativeOptions(doctor, date);
  const createdOffers = [];

  for (const apt of affectedAppointments) {
    const existingOffer = await RescheduleOffer.findOne({
      appointment: apt._id,
      status: 'Pending',
    });
    if (existingOffer) {
      createdOffers.push(existingOffer);
      continue;
    }

    const offer = await RescheduleOffer.create({
      appointment: apt._id,
      patient: apt.patient._id,
      originalDoctor: doctor._id,
      reason: reason || `${doctor.user?.name || 'Doctor'} schedule updated`,
      recommendedOptions: options,
      status: 'Pending',
    });
    createdOffers.push(offer);

    if (apt.patient?.user) {
      await sendNotification({
        recipientUserId: apt.patient.user,
        title: `Schedule Change Notice · ${apt.tokenNumber}`,
        message: `${doctor.user?.name || 'Your doctor'} is unavailable on ${date}. Please confirm one of the recommended alternative slots.`,
        type: 'appointment',
        relatedAppointment: apt._id,
      });
      emitToUser(apt.patient.user, 'reschedule:offer', {
        offerId: offer._id.toString(),
        appointmentId: apt._id.toString(),
        options,
      });
    }
  }

  return { affectedCount: affectedAppointments.length, offers: createdOffers, options };
}

/**
 * Requires explicit patient confirmation before updating the appointment.
 */
export async function respondToRescheduleOffer({ offerId, patientId, decision, optionIndex = 0 }) {
  const offer = await RescheduleOffer.findOne({
    _id: offerId,
    patient: patientId,
    status: 'Pending',
  }).populate('patient');

  if (!offer) throw new ApiError(404, 'Pending reschedule offer not found.');

  const appointment = await Appointment.findById(offer.appointment);
  if (!appointment) throw new ApiError(404, 'Linked appointment not found.');

  if (decision === 'decline') {
    offer.status = 'Declined';
    offer.respondedAt = new Date();
    await offer.save();

    appointment.status = 'Cancelled';
    appointment.cancelledAt = new Date();
    appointment.cancelReason = 'Patient declined alternative reschedule options';
    await appointment.save();

    await Queue.findOneAndUpdate({ appointment: appointment._id }, { status: 'Cancelled' });
    return { offer, appointment };
  }

  const chosen = offer.recommendedOptions?.[optionIndex];
  if (!chosen) {
    throw new ApiError(400, 'Selected alternative slot option is invalid.');
  }

  const conflict = await Appointment.exists({
    _id: { $ne: appointment._id },
    doctor: chosen.doctorId,
    date: chosen.date,
    timeSlot: chosen.timeSlot,
    visitType: 'Scheduled',
    status: { $in: ['Confirmed', 'Checked-In', 'In Consultation'] },
  });
  if (conflict) {
    throw new ApiError(409, 'Selected alternative slot was just booked. Please pick another option.');
  }

  const oldDoctorId = appointment.doctor;
  const oldDate = appointment.date;

  appointment.doctor = chosen.doctorId;
  appointment.date = chosen.date;
  appointment.timeSlot = chosen.timeSlot;
  appointment.status = 'Confirmed';
  await appointment.save();

  await Queue.findOneAndUpdate(
    { appointment: appointment._id },
    { doctor: chosen.doctorId, queueDate: chosen.date, status: 'Waiting' }
  );

  offer.status = 'Confirmed';
  offer.chosenOption = {
    doctorId: chosen.doctorId,
    date: chosen.date,
    timeSlot: chosen.timeSlot,
  };
  offer.respondedAt = new Date();
  await offer.save();

  await recalculateDoctorQueue(oldDoctorId, oldDate);
  await recalculateDoctorQueue(chosen.doctorId, chosen.date);

  if (offer.patient?.user) {
    await sendNotification({
      recipientUserId: offer.patient.user,
      title: `Reschedule Confirmed · ${appointment.tokenNumber}`,
      message: `Your appointment is confirmed with ${chosen.doctorName} on ${chosen.date} at ${chosen.timeSlot}.`,
      type: 'appointment',
      relatedAppointment: appointment._id,
    });
  }

  return { offer, appointment };
}
