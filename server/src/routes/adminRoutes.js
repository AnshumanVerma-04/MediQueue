import { Router } from 'express';
import {
  getAdministrativeReports,
  getAuditLogs,
  getHospitalAnalytics,
  getSystemSettings,
  updateSystemSettings,
} from '../controllers/adminController.js';
import { authorizeRoles, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect, authorizeRoles('admin'));

router.get('/analytics', getHospitalAnalytics);
router.get('/reports', getAdministrativeReports);
router.get('/audit-logs', getAuditLogs);
router.get('/settings', getSystemSettings);
router.patch('/settings', updateSystemSettings);

export default router;
