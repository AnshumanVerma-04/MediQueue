import { Router } from 'express';
import { body } from 'express-validator';
import {
  createStaffUser,
  getMyUser,
  listUsers,
  toggleUserStatus,
  updateMyUser,
} from '../controllers/userController.js';
import { authorizeRoles, protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(protect);

router.get('/me', getMyUser);
router.patch(
  '/me',
  [
    body('name').optional().trim().isLength({ min: 2, max: 100 }),
    body('phone').optional().trim().isLength({ max: 30 }),
    validateRequest,
  ],
  updateMyUser
);

router.get('/', authorizeRoles('admin'), listUsers);
router.post(
  '/',
  authorizeRoles('admin'),
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Valid name required.'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email required.'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
    body('role').isIn(['receptionist', 'admin']).withMessage('Role must be receptionist or admin.'),
    validateRequest,
  ],
  createStaffUser
);
router.patch(
  '/:id/status',
  authorizeRoles('admin'),
  [body('isActive').isBoolean().withMessage('isActive boolean is required.'), validateRequest],
  toggleUserStatus
);

export default router;
