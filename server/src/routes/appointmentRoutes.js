import { Router } from 'express';
import { body } from 'express-validator';
import {
  cancelAppointment,
  checkInAppointment,
  checkInViaQr,
  createAppointment,
  getAppointmentQr,
  getMyRescheduleOffers,
  listAppointments,
  rescheduleAppointment,
  respondRescheduleOffer,
  triggerSmartRescheduleDetection,
  updateConsultationStatus,
} from '../controllers/appointmentController.js';
import { authorizeRoles, protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(protect);

router.get('/', authorizeRoles('patient', 'doctor', 'receptionist', 'admin'), listAppointments);

router.post(
  '/',
  authorizeRoles('patient', 'receptionist', 'admin'),
  [
    body('doctorId').isMongoId().withMessage('Valid doctorId is required.'),
    body('date').trim().notEmpty().withMessage('Appointment date is required.'),
    body('timeSlot').trim().notEmpty().withMessage('Time slot is required.'),
    body('visitType').optional().isIn(['Scheduled', 'Walk-In', 'Emergency']),
    validateRequest,
  ],
  createAppointment
);

// Smart Rescheduling
router.post(
  '/smart-reschedule/detect',
  authorizeRoles('doctor', 'admin'),
  [body('date').trim().notEmpty().withMessage('Date is required.'), validateRequest],
  triggerSmartRescheduleDetection
);
router.get('/reschedule-offers/my', authorizeRoles('patient'), getMyRescheduleOffers);
router.post(
  '/reschedule-offers/:offerId/respond',
  authorizeRoles('patient'),
  [body('decision').isIn(['accept', 'decline']).withMessage('Decision must be accept or decline.'), validateRequest],
  respondRescheduleOffer
);

// QR Code Check-In
router.get('/:id/qr', authorizeRoles('patient', 'receptionist', 'admin'), getAppointmentQr);
router.post(
  '/qr-check-in',
  authorizeRoles('receptionist', 'admin'),
  [body('qrPayload').notEmpty().withMessage('qrPayload is required.'), validateRequest],
  checkInViaQr
);

router.patch('/:id/cancel', authorizeRoles('patient', 'receptionist', 'admin'), cancelAppointment);

router.patch(
  '/:id/reschedule',
  authorizeRoles('patient', 'receptionist', 'admin'),
  [
    body('date').trim().notEmpty().withMessage('New date is required.'),
    body('timeSlot').trim().notEmpty().withMessage('New time slot is required.'),
    validateRequest,
  ],
  rescheduleAppointment
);

router.patch('/:id/check-in', authorizeRoles('receptionist', 'admin'), checkInAppointment);

router.patch(
  '/:id/status',
  authorizeRoles('doctor', 'receptionist', 'admin'),
  [
    body('status')
      .isIn(['In Consultation', 'Completed', 'No-Show', 'Cancelled'])
      .withMessage('Invalid status transition.'),
    validateRequest,
  ],
  updateConsultationStatus
);

export default router;
