import Department from '../models/Department.js';
import Doctor from '../models/Doctor.js';
import Queue from '../models/Queue.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { recordAuditLog } from '../services/auditService.js';

// GET /api/departments (Public)
export const listDepartments = asyncHandler(async (_req, res) => {
  const departments = await Department.find().populate({
    path: 'headDoctor',
    populate: { path: 'user', select: 'name' },
  });

  const today = new Date().toISOString().slice(0, 10);
  const enriched = await Promise.all(
    departments.map(async (dept) => {
      const [doctorsCount, activeQueue] = await Promise.all([
        Doctor.countDocuments({ department: dept._id }),
        Queue.countDocuments({ department: dept._id, queueDate: today, status: { $in: ['Waiting', 'Called'] } }),
      ]);
      return {
        ...dept.toJSON(),
        doctorsCount,
        activeQueue,
      };
    })
  );

  res.json({ success: true, count: enriched.length, departments: enriched });
});

// POST /api/departments (Admin only)
export const createDepartment = asyncHandler(async (req, res) => {
  const { name, code, floor, wing, description, services, avgWaitMinutes } = req.body;

  const department = await Department.create({
    name,
    code,
    floor,
    wing,
    description,
    services: Array.isArray(services) ? services : [],
    avgWaitMinutes: avgWaitMinutes !== undefined ? Number(avgWaitMinutes) : 12,
  });

  await recordAuditLog({
    req,
    action: 'ADMIN_DEPARTMENT_CREATE',
    resourceType: 'Department',
    resourceId: department._id,
    details: { name: department.name, code: department.code },
  });

  res.status(201).json({ success: true, department });
});

// PATCH /api/departments/:id (Admin only)
export const updateDepartment = asyncHandler(async (req, res) => {
  const allowed = ['name', 'code', 'floor', 'wing', 'headDoctor', 'description', 'services', 'status', 'avgWaitMinutes'];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  const department = await Department.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });
  if (!department) throw new ApiError(404, 'Department not found.');

  await recordAuditLog({
    req,
    action: 'ADMIN_DEPARTMENT_UPDATE',
    resourceType: 'Department',
    resourceId: department._id,
    details: updates,
  });

  res.json({ success: true, department });
});
