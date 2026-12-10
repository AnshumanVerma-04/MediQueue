import crypto from 'crypto';
import Patient from '../models/Patient.js';
import User from '../models/User.js';
import Doctor from '../models/Doctor.js';
import Appointment from '../models/Appointment.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { recordAuditLog } from '../services/auditService.js';

// GET /api/patients/me (Patient own profile)
export const getMyPatientProfile = asyncHandler(async (req, res) => {
  const patient = await Patient.findOne({ user: req.user._id }).populate('user', 'name email phone role');
  if (!patient) throw new ApiError(404, 'Patient profile not found.');
  res.json({ success: true, patient });
});

// PATCH /api/patients/me
export const updateMyPatientProfile = asyncHandler(async (req, res) => {
  const allowed = ['age', 'gender', 'bloodGroup', 'phone', 'address', 'emergencyContact', 'allergies', 'chronicConditions'];
  const updates = {};
  for (const field of allowed) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }

  if (req.body.name || req.body.phone) {
    await User.findByIdAndUpdate(req.user._id, {
      ...(req.body.name ? { name: req.body.name } : {}),
      ...(req.body.phone ? { phone: req.body.phone } : {}),
    });
  }

  const patient = await Patient.findOneAndUpdate({ user: req.user._id }, updates, {
    new: true,
    runValidators: true,
  }).populate('user', 'name email phone');

  res.json({ success: true, patient });
});

// GET /api/patients (Receptionist, Doctor, Admin - paginated)
export const searchPatients = asyncHandler(async (req, res) => {
  const q = (req.query.q || '').trim();
  const { page, limit, skip } = parsePagination(req.query, 50, 100);
  const patients = await Patient.find().populate('user', 'name email phone isActive').sort({ createdAt: -1 });

  const filtered = q
    ? patients.filter((p) => {
        const name = p.user?.name?.toLowerCase() || '';
        const email = p.user?.email?.toLowerCase() || '';
        const mrn = p.mrn?.toLowerCase() || '';
        const phone = (p.phone || p.user?.phone || '').toLowerCase();
        const needle = q.toLowerCase();
        return name.includes(needle) || email.includes(needle) || mrn.includes(needle) || phone.includes(needle);
      })
    : patients;

  const paged = filtered.slice(skip, skip + limit);
  res.json({
    success: true,
    count: paged.length,
    pagination: buildPaginationMeta(filtered.length, page, limit),
    patients: paged,
  });
});

// POST /api/patients (Receptionist, Admin)
export const registerPatientByDesk = asyncHandler(async (req, res) => {
  const { name, email, phone, age, gender, bloodGroup, address, emergencyContact, allergies } = req.body;

  const resolvedEmail = email ? email.toLowerCase() : `walkin.${Date.now()}@mediqueue.local`;
  const existing = await User.findOne({ email: resolvedEmail });
  if (existing) {
    throw new ApiError(409, 'A patient with this email is already registered.');
  }

  const tempPassword = crypto.randomBytes(12).toString('hex');
  const user = await User.create({
    name,
    email: resolvedEmail,
    password: tempPassword,
    role: 'patient',
    phone: phone || '',
  });

  const patient = await Patient.create({
    user: user._id,
    age: age ? Number(age) : undefined,
    gender: gender || 'Prefer not to say',
    bloodGroup: bloodGroup || 'Unknown',
    phone: phone || '',
    address: address || '',
    emergencyContact: emergencyContact || {},
    allergies: Array.isArray(allergies) ? allergies : allergies ? [allergies] : [],
  });

  await recordAuditLog({
    req,
    action: 'PATIENT_REGISTERED_BY_DESK',
    resourceType: 'Patient',
    resourceId: patient._id,
    details: { mrn: patient.mrn },
  });

  res.status(201).json({
    success: true,
    patient: await patient.populate('user', 'name email phone'),
  });
});

// GET /api/patients/:id
export const getPatientById = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id).populate('user', 'name email phone');
  if (!patient) throw new ApiError(404, 'Patient not found.');

  if (req.user.role === 'patient' && !patient.user._id.equals(req.user._id)) {
    throw new ApiError(403, 'You can only view your own patient profile.');
  }

  if (req.user.role === 'doctor') {
    const doctor = await Doctor.findOne({ user: req.user._id });
    if (!doctor) throw new ApiError(403, 'Doctor profile not linked.');
    const hasAssignment = await Appointment.exists({ doctor: doctor._id, patient: patient._id });
    if (!hasAssignment) {
      throw new ApiError(403, 'Access restricted: patient has no appointment assigned to you.');
    }
  }

  res.json({ success: true, patient });
});
