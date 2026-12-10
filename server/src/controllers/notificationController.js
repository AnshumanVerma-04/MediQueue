import Notification from '../models/Notification.js';
import User from '../models/User.js';
import Appointment from '../models/Appointment.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getNotificationChannelsStatus, sendNotification } from '../services/notificationService.js';
import { recordAuditLog } from '../services/auditService.js';

// GET /api/notifications (Protected: own notifications)
export const getMyNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ recipient: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50);

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  res.json({ success: true, unreadCount, notifications });
});

// PATCH /api/notifications/:id/read
export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({
    _id: req.params.id,
    recipient: req.user._id,
  });
  if (!notification) throw new ApiError(404, 'Notification not found.');

  notification.isRead = true;
  notification.readAt = new Date();
  await notification.save();

  res.json({ success: true, notification });
});

// PATCH /api/notifications/read-all
export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { recipient: req.user._id, isRead: false },
    { isRead: true, readAt: new Date() }
  );
  res.json({ success: true, message: 'All notifications marked as read.' });
});

// POST /api/notifications/register-device (Register FCM push token)
export const registerPushDevice = asyncHandler(async (req, res) => {
  const { fcmToken } = req.body;
  if (!fcmToken) throw new ApiError(400, 'fcmToken is required.');

  await User.findByIdAndUpdate(req.user._id, {
    $addToSet: { fcmTokens: fcmToken },
  });

  res.json({ success: true, message: 'Device registered for push notifications.' });
});

// POST /api/notifications/send-reminders (Admin / Receptionist)
export const sendAppointmentReminders = asyncHandler(async (req, res) => {
  const targetDate = req.body.date || new Date().toISOString().slice(0, 10);
  const upcoming = await Appointment.find({
    date: targetDate,
    status: 'Confirmed',
  })
    .populate({ path: 'patient', select: 'user' })
    .populate({ path: 'doctor', select: 'roomNumber', populate: { path: 'user', select: 'name' } });

  let sentCount = 0;
  for (const apt of upcoming) {
    if (apt.patient?.user) {
      await sendNotification({
        recipientUserId: apt.patient.user,
        title: `Appointment Reminder · ${apt.tokenNumber}`,
        message: `Reminder: ${apt.doctor?.user?.name || 'Doctor'} on ${apt.date} at ${apt.timeSlot} (${apt.doctor?.roomNumber || 'Clinic'}).`,
        type: 'appointment',
        relatedAppointment: apt._id,
      });
      sentCount += 1;
    }
  }

  await recordAuditLog({
    req,
    action: 'APPOINTMENT_REMINDERS_SENT',
    resourceType: 'Notification',
    details: { targetDate, sentCount },
  });

  res.json({ success: true, sentCount, targetDate });
});

// GET /api/notifications/channels (Admin)
export const getChannelStatus = asyncHandler(async (_req, res) => {
  res.json({ success: true, channels: getNotificationChannelsStatus() });
});
