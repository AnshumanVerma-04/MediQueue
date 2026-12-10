import User from '../models/User.js';
import Patient from '../models/Patient.js';
import Doctor from '../models/Doctor.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { clearAuthCookie, setAuthCookie, signToken } from '../utils/jwt.js';
import { recordAuditLog } from '../services/auditService.js';

async function attachRoleProfile(user) {
  const safeUser = user.toJSON();
  if (user.role === 'patient') {
    const patient = await Patient.findOne({ user: user._id });
    return { ...safeUser, patientProfile: patient || null };
  }
  if (user.role === 'doctor') {
    const doctor = await Doctor.findOne({ user: user._id }).populate('department', 'name code floor wing');
    return { ...safeUser, doctorProfile: doctor || null };
  }
  return safeUser;
}

// POST /api/auth/register (Patient registration)
export const registerPatient = asyncHandler(async (req, res) => {
  const { name, email, password, phone, age, gender, bloodGroup, address } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const user = await User.create({
    name,
    email,
    password,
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
  });

  const token = signToken(user);
  setAuthCookie(res, token);

  await recordAuditLog({
    req,
    actorId: user._id,
    actorRole: 'patient',
    action: 'AUTH_PATIENT_REGISTER',
    resourceType: 'User',
    resourceId: user._id,
    details: { mrn: patient.mrn },
  });

  res.status(201).json({
    success: true,
    token,
    user: { ...user.toJSON(), patientProfile: patient },
  });
});

// POST /api/auth/login (Supports Patient, Doctor, Receptionist, Admin)
export const login = asyncHandler(async (req, res) => {
  const { email, password, role } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    await recordAuditLog({
      req,
      action: 'AUTH_LOGIN_FAILED',
      resourceType: 'User',
      status: 'DENIED',
      details: { email: email.toLowerCase() },
    });
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Contact hospital administration.');
  }

  if (role && user.role !== role) {
    throw new ApiError(403, `This account is registered under the ${user.role} role, not ${role}.`);
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signToken(user);
  setAuthCookie(res, token);

  await recordAuditLog({
    req,
    actorId: user._id,
    actorRole: user.role,
    action: 'AUTH_LOGIN',
    resourceType: 'User',
    resourceId: user._id,
  });

  const profile = await attachRoleProfile(user);

  res.json({
    success: true,
    token,
    user: profile,
  });
});

// POST /api/auth/logout
export const logout = asyncHandler(async (req, res) => {
  clearAuthCookie(res);

  if (req.user) {
    await recordAuditLog({
      req,
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'AUTH_LOGOUT',
      resourceType: 'User',
      resourceId: req.user._id,
    });
  }

  res.json({ success: true, message: 'Signed out successfully.' });
});

// GET /api/auth/me
export const getCurrentUser = asyncHandler(async (req, res) => {
  const profile = await attachRoleProfile(req.user);
  res.json({ success: true, user: profile });
});

// PATCH /api/auth/change-password
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!user || !(await user.comparePassword(currentPassword))) {
    throw new ApiError(401, 'Current password is incorrect.');
  }

  user.password = newPassword;
  await user.save();

  const token = signToken(user);
  setAuthCookie(res, token);

  await recordAuditLog({
    req,
    actorId: user._id,
    actorRole: user.role,
    action: 'AUTH_PASSWORD_CHANGE',
    resourceType: 'User',
    resourceId: user._id,
  });

  res.json({
    success: true,
    message: 'Password updated successfully.',
    token,
  });
});
