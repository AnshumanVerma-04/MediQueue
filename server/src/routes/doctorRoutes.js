import { Router } from 'express';
import { body } from 'express-validator';
import {
  addDoctorBreak,
  createDoctor,
  getDoctorAvailableSlots,
  getDoctorById,
  listDoctors,
  reportDelay,
  toggleDoctorBreak,
  updateDoctorByAdmin,
  updateMyAvailability,
} from '../controllers/doctorController.js';
import { authorizeRoles, protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();

// Public doctor directory & real-time slot queries
router.get('/', listDoctors);
router.get('/:id/slots', getDoctorAvailableSlots);
router.get('/:id', getDoctorById);

// Doctor self-management routes
router.patch(
  '/me/availability',
  protect,
  authorizeRoles('doctor'),
  [
    body('availabilityStatus')
      .optional()
      .isIn(['Available', 'In Consultation', 'On Break', 'Offline'])
      .withMessage('Invalid availability status.'),
    validateRequest,
  ],
  updateMyAvailability
);

router.post(
  '/me/breaks',
  protect,
  authorizeRoles('doctor'),
  [
    body('label').trim().notEmpty().withMessage('Break label is required.'),
    body('start').trim().notEmpty().withMessage('Start time is required.'),
    body('end').trim().notEmpty().withMessage('End time is required.'),
    validateRequest,
  ],
  addDoctorBreak
);

router.patch('/me/breaks/:breakId', protect, authorizeRoles('doctor'), toggleDoctorBreak);

router.post(
  '/me/delay',
  protect,
  authorizeRoles('doctor'),
  [
    body('delayMinutes').isInt({ min: 0, max: 180 }).withMessage('delayMinutes must be between 0 and 180.'),
    validateRequest,
  ],
  reportDelay
);

// Admin doctor management
router.post(
  '/',
  protect,
  authorizeRoles('admin'),
  [
    body('name').trim().isLength({ min: 2 }).withMessage('Doctor name is required.'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
    body('departmentId').isMongoId().withMessage('Valid departmentId is required.'),
    body('specialty').trim().notEmpty().withMessage('Specialty is required.'),
    body('roomNumber').trim().notEmpty().withMessage('Room number is required.'),
    validateRequest,
  ],
  createDoctor
);

router.patch('/:id', protect, authorizeRoles('admin'), updateDoctorByAdmin);

export default router;
