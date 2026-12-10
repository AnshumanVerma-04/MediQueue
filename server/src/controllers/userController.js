import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { recordAuditLog } from '../services/auditService.js';

// GET /api/users/me
export const getMyUser = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});

// PATCH /api/users/me
export const updateMyUser = asyncHandler(async (req, res) => {
  const { name, phone, avatarUrl } = req.body;
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (phone !== undefined) updates.phone = phone;
  if (avatarUrl !== undefined) updates.avatarUrl = avatarUrl;

  const updated = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  res.json({ success: true, user: updated });
});

// GET /api/users (Admin only, paginated)
export const listUsers = asyncHandler(async (req, res) => {
  const { role, q } = req.query;
  const { page, limit, skip } = parsePagination(req.query, 50, 100);
  const filter = {};
  if (role) filter.role = role.includes(',') ? { $in: role.split(',').map((r) => r.trim()) } : role;
  if (q) {
    filter.$or = [
      { name: { $regex: q, $options: 'i' } },
      { email: { $regex: q, $options: 'i' } },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    count: users.length,
    pagination: buildPaginationMeta(total, page, limit),
    users,
  });
});

// POST /api/users (Admin only: create receptionist, admin, or staff user)
export const createStaffUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone } = req.body;

  if (!['receptionist', 'admin'].includes(role)) {
    throw new ApiError(400, 'Use dedicated patient/doctor endpoints for patient or doctor onboarding.');
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'Email is already registered.');
  }

  const user = await User.create({ name, email, password, role, phone: phone || '' });

  await recordAuditLog({
    req,
    action: 'ADMIN_USER_CREATE',
    resourceType: 'User',
    resourceId: user._id,
    details: { role, email: user.email },
  });

  res.status(201).json({ success: true, user });
});

// PATCH /api/users/:id/status (Admin only)
export const toggleUserStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found.');

  if (user._id.equals(req.user._id) && isActive === false) {
    throw new ApiError(400, 'Administrators cannot deactivate their own active account.');
  }

  user.isActive = Boolean(isActive);
  await user.save();

  await recordAuditLog({
    req,
    action: 'ADMIN_USER_STATUS_UPDATE',
    resourceType: 'User',
    resourceId: user._id,
    details: { isActive: user.isActive },
  });

  res.json({ success: true, user });
});
