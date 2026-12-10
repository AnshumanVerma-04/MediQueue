import { Router } from 'express';
import { body } from 'express-validator';
import {
  changePassword,
  getCurrentUser,
  login,
  logout,
  registerPatient,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();

router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters.'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
    validateRequest,
  ],
  registerPatient
);

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
    body('role').optional().isIn(['patient', 'doctor', 'receptionist', 'admin']).withMessage('Invalid role.'),
    validateRequest,
  ],
  login
);

router.post('/logout', logout);
router.get('/me', protect, getCurrentUser);

router.patch(
  '/change-password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters.'),
    validateRequest,
  ],
  changePassword
);

export default router;
