import { Router } from 'express';
import { body } from 'express-validator';
import { createDepartment, listDepartments, updateDepartment } from '../controllers/departmentController.js';
import { authorizeRoles, protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();

router.get('/', listDepartments);

router.post(
  '/',
  protect,
  authorizeRoles('admin'),
  [
    body('name').trim().notEmpty().withMessage('Department name is required.'),
    body('code').trim().isLength({ min: 2, max: 6 }).withMessage('Code must be 2–6 characters.'),
    validateRequest,
  ],
  createDepartment
);

router.patch('/:id', protect, authorizeRoles('admin'), updateDepartment);

export default router;
