import { Router } from 'express';
import { body } from 'express-validator';
import {
  generateTokenForAppointment,
  getDoctorQueue,
  getMyQueueStatus,
  getWaitTimePrediction,
  listAllQueues,
  updateQueueEntry,
} from '../controllers/queueController.js';
import { authorizeRoles, protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(protect);

router.get('/predict', getWaitTimePrediction);
router.get('/my', authorizeRoles('patient'), getMyQueueStatus);
router.get('/doctor', authorizeRoles('doctor'), getDoctorQueue);
router.get('/', authorizeRoles('receptionist', 'admin'), listAllQueues);

router.post(
  '/generate-token',
  authorizeRoles('receptionist', 'admin'),
  [
    body('appointmentId').isMongoId().withMessage('Valid appointmentId is required.'),
    body('priority').optional().isIn(['Normal', 'Urgent', 'Emergency']),
    validateRequest,
  ],
  generateTokenForAppointment
);

router.patch(
  '/:id',
  authorizeRoles('doctor', 'receptionist', 'admin'),
  [
    body('status')
      .optional()
      .isIn(['Waiting', 'Checked-in', 'In consultation', 'Completed', 'No-show', 'Cancelled']),
    body('priority').optional().isIn(['Normal', 'Urgent', 'Emergency']),
    validateRequest,
  ],
  updateQueueEntry
);

export default router;
