import Patient from '../models/Patient.js';
import Doctor from '../models/Doctor.js';
import WaitlistEntry from '../models/WaitlistEntry.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { acceptWaitlistOffer, rejectWaitlistOffer } from '../services/waitlistService.js';

// POST /api/waitlist (Patient joins smart waiting list)
export const joinWaitlist = asyncHandler(async (req, res) => {
  const { doctorId, preferredDate, preferredSlots = [], reason = 'Outpatient consultation' } = req.body;

  const patient = await Patient.findOne({ user: req.user._id });
  if (!patient) throw new ApiError(404, 'Patient profile not found.');

  const doctor = await Doctor.findById(doctorId);
  if (!doctor) throw new ApiError(404, 'Doctor not found.');

  const existing = await WaitlistEntry.findOne({
    patient: patient._id,
    doctor: doctor._id,
    preferredDate,
    status: { $in: ['Active', 'Offered'] },
  });
  if (existing) {
    throw new ApiError(409, 'You are already on the waiting list for this doctor and date.');
  }

  const entry = await WaitlistEntry.create({
    patient: patient._id,
    doctor: doctor._id,
    department: doctor.department,
    preferredDate,
    preferredSlots,
    reason,
    status: 'Active',
  });

  res.status(201).json({ success: true, waitlistEntry: entry });
});

// GET /api/waitlist/my (Patient views own waitlist entries & offers)
export const getMyWaitlist = asyncHandler(async (req, res) => {
  const patient = await Patient.findOne({ user: req.user._id });
  if (!patient) return res.json({ success: true, entries: [] });

  const entries = await WaitlistEntry.find({ patient: patient._id })
    .populate({ path: 'doctor', select: 'roomNumber specialty', populate: { path: 'user', select: 'name' } })
    .populate('department', 'name code')
    .sort({ createdAt: -1 });

  res.json({ success: true, entries });
});

// POST /api/waitlist/:id/accept
export const acceptOffer = asyncHandler(async (req, res) => {
  const patient = await Patient.findOne({ user: req.user._id });
  if (!patient) throw new ApiError(404, 'Patient profile not found.');

  const result = await acceptWaitlistOffer(req.params.id, patient._id, req.user._id);
  res.json({ success: true, ...result });
});

// POST /api/waitlist/:id/reject
export const rejectOffer = asyncHandler(async (req, res) => {
  const patient = await Patient.findOne({ user: req.user._id });
  if (!patient) throw new ApiError(404, 'Patient profile not found.');

  const entry = await rejectWaitlistOffer(req.params.id, patient._id);
  res.json({ success: true, waitlistEntry: entry });
});
