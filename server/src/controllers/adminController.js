import User from '../models/User.js';
import Patient from '../models/Patient.js';
import Doctor from '../models/Doctor.js';
import Department from '../models/Department.js';
import Appointment from '../models/Appointment.js';
import Queue from '../models/Queue.js';
import AuditLog from '../models/AuditLog.js';
import SystemSettings from '../models/SystemSettings.js';
import asyncHandler from '../utils/asyncHandler.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { recordAuditLog } from '../services/auditService.js';

// GET /api/admin/analytics
export const getHospitalAnalytics = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    totalPatients,
    totalDoctors,
    totalDepartments,
    totalAppointments,
    activeQueueCount,
    appointmentsByStatus,
    departmentLoad,
    peakHours,
    avgWaitAgg,
    doctorUtilization,
    weeklyThroughputAgg,
  ] = await Promise.all([
    User.countDocuments(),
    Patient.countDocuments(),
    Doctor.countDocuments(),
    Department.countDocuments(),
    Appointment.countDocuments(),
    Queue.countDocuments({ status: { $in: ['Waiting', 'Checked-in', 'In consultation'] } }),
    Appointment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Appointment.aggregate([
      {
        $lookup: {
          from: 'departments',
          localField: 'department',
          foreignField: '_id',
          as: 'dept',
        },
      },
      { $unwind: '$dept' },
      {
        $group: {
          _id: '$dept.name',
          appointments: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
          cancelled: { $sum: { $cond: [{ $eq: ['$status', 'Cancelled'] }, 1, 0] } },
        },
      },
      { $sort: { appointments: -1 } },
    ]),
    Appointment.aggregate([
      {
        $group: {
          _id: '$timeSlot',
          visits: { $sum: 1 },
          walkIns: { $sum: { $cond: [{ $eq: ['$visitType', 'Walk-In'] }, 1, 0] } },
        },
      },
      { $sort: { visits: -1 } },
      { $limit: 10 },
    ]),
    Queue.aggregate([
      {
        $group: {
          _id: null,
          avgWaitMinutes: { $avg: '$estimatedWaitMinutes' },
        },
      },
    ]),
    Appointment.aggregate([
      {
        $group: {
          _id: '$doctor',
          total: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
        },
      },
      {
        $lookup: {
          from: 'doctors',
          localField: '_id',
          foreignField: '_id',
          as: 'doctor',
        },
      },
      { $unwind: '$doctor' },
      {
        $lookup: {
          from: 'users',
          localField: 'doctor.user',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
      {
        $project: {
          doctorName: '$user.name',
          total: 1,
          completed: 1,
          slotCapacity: { $size: { $ifNull: ['$doctor.slots', []] } },
          utilizationPct: {
            $cond: [
              { $gt: [{ $size: { $ifNull: ['$doctor.slots', []] } }, 0] },
              {
                $min: [
                  100,
                  {
                    $round: [
                      {
                        $multiply: [
                          { $divide: ['$total', { $size: { $ifNull: ['$doctor.slots', []] } }] },
                          100,
                        ],
                      },
                      1,
                    ],
                  },
                ],
              },
              0,
            ],
          },
        },
      },
    ]),
    Appointment.aggregate([
      {
        $group: {
          _id: '$date',
          scheduled: { $sum: { $cond: [{ $eq: ['$visitType', 'Scheduled'] }, 1, 0] } },
          walkIn: { $sum: { $cond: [{ $ne: ['$visitType', 'Scheduled'] }, 1, 0] } },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
          noShow: { $sum: { $cond: [{ $eq: ['$status', 'No-Show'] }, 1, 0] } },
        },
      },
      { $sort: { _id: -1 } },
      { $limit: 7 },
    ]),
  ]);

  const statusMap = Object.fromEntries(appointmentsByStatus.map((s) => [s._id, s.count]));
  const denom = Math.max(1, totalAppointments);
  const completionRate = Math.round(((statusMap.Completed || 0) / denom) * 1000) / 10;
  const cancellationRate = Math.round(((statusMap.Cancelled || 0) / denom) * 1000) / 10;
  const noShowRate = Math.round(((statusMap['No-Show'] || 0) / denom) * 1000) / 10;
  const avgWaitMinutes = Math.round(avgWaitAgg[0]?.avgWaitMinutes || 0);

  res.json({
    success: true,
    analytics: {
      summary: {
        totalUsers,
        totalPatients,
        totalDoctors,
        totalDepartments,
        totalAppointments,
        activeQueueCount,
        completionRate,
        cancellationRate,
        noShowRate,
        avgWaitMinutes,
      },
      appointmentsByStatus,
      departmentLoad,
      peakHours: peakHours.map((p) => ({ slot: p._id, visits: p.visits, walkIns: p.walkIns })),
      doctorUtilization,
      weeklyThroughput: weeklyThroughputAgg
        .reverse()
        .map((d) => ({ day: d._id, scheduled: d.scheduled, walkIn: d.walkIn, completed: d.completed, noShow: d.noShow })),
    },
  });
});

// GET /api/admin/reports
export const getAdministrativeReports = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  const dateFilter = {};
  if (startDate || endDate) {
    dateFilter.date = {};
    if (startDate) dateFilter.date.$gte = startDate;
    if (endDate) dateFilter.date.$lte = endDate;
  }

  const [doctorWorkload, queuePerformance, visitTypes] = await Promise.all([
    Appointment.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: '$doctor',
          total: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
          cancelled: { $sum: { $cond: [{ $eq: ['$status', 'Cancelled'] }, 1, 0] } },
          noShows: { $sum: { $cond: [{ $eq: ['$status', 'No-Show'] }, 1, 0] } },
        },
      },
      {
        $lookup: {
          from: 'doctors',
          localField: '_id',
          foreignField: '_id',
          as: 'doctor',
        },
      },
      { $unwind: '$doctor' },
      {
        $lookup: {
          from: 'users',
          localField: 'doctor.user',
          foreignField: '_id',
          as: 'doctorUser',
        },
      },
      { $unwind: '$doctorUser' },
      {
        $project: {
          doctorName: '$doctorUser.name',
          roomNumber: '$doctor.roomNumber',
          total: 1,
          completed: 1,
          cancelled: 1,
          noShows: 1,
        },
      },
    ]),
    Queue.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          avgWaitMinutes: { $avg: '$estimatedWaitMinutes' },
        },
      },
    ]),
    Appointment.aggregate([
      { $match: dateFilter },
      { $group: { _id: '$visitType', count: { $sum: 1 } } },
    ]),
  ]);

  await recordAuditLog({
    req,
    action: 'ADMIN_REPORT_ACCESSED',
    resourceType: 'Report',
    details: { startDate, endDate },
  });

  res.json({
    success: true,
    reports: {
      generatedAt: new Date().toISOString(),
      doctorWorkload,
      queuePerformance,
      visitTypes,
    },
  });
});

// GET /api/admin/audit-logs (Paginated)
export const getAuditLogs = asyncHandler(async (req, res) => {
  const { action, status } = req.query;
  const { page, limit, skip } = parsePagination(req.query, 25, 100);
  const filter = {};
  if (action) filter.action = action;
  if (status) filter.status = status;

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .populate('actor', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    AuditLog.countDocuments(filter),
  ]);

  res.json({
    success: true,
    count: logs.length,
    pagination: buildPaginationMeta(total, page, limit),
    logs,
  });
});

// GET /api/admin/settings
export const getSystemSettings = asyncHandler(async (_req, res) => {
  let settings = await SystemSettings.findOne({ key: 'default' });
  if (!settings) {
    settings = await SystemSettings.create({ key: 'default' });
  }
  res.json({ success: true, settings });
});

// PATCH /api/admin/settings
export const updateSystemSettings = asyncHandler(async (req, res) => {
  const allowed = [
    'hospitalName',
    'defaultConsultMins',
    'maxWalkInsPerHour',
    'autoNotifyQueueThreshold',
    'smsRemindersEnabled',
    'allowSameDayReschedule',
    'maintenanceMode',
  ];
  const updates = {};
  for (const field of allowed) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }

  const settings = await SystemSettings.findOneAndUpdate(
    { key: 'default' },
    { $set: updates },
    { upsert: true, new: true, runValidators: true }
  );

  await recordAuditLog({
    req,
    action: 'ADMIN_SETTINGS_UPDATED',
    resourceType: 'SystemSettings',
    resourceId: settings._id,
    details: updates,
  });

  res.json({ success: true, settings });
});
