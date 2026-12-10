import { Router } from 'express';
import {
  getChannelStatus,
  getMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  registerPushDevice,
  sendAppointmentReminders,
} from '../controllers/notificationController.js';
import { authorizeRoles, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.get('/', getMyNotifications);
router.patch('/read-all', markAllNotificationsRead);
router.patch('/:id/read', markNotificationRead);
router.post('/register-device', registerPushDevice);
router.post('/send-reminders', authorizeRoles('admin', 'receptionist'), sendAppointmentReminders);
router.get('/channels', authorizeRoles('admin'), getChannelStatus);

export default router;
