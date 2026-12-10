import { Router } from 'express';
import { body } from 'express-validator';
import {
  getMyPatientProfile,
  getPatientById,
  registerPatientByDesk,
  searchPatients,
  updateMyPatientProfile,
} from '../controllers/patientController.js';
import { authorizeRoles, protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(protect);

router.get('/me', authorizeRoles('patient'), getMyPatientProfile);
router.patch('/me', authorizeRoles('patient'), updateMyPatientProfile);

router.get('/', authorizeRoles('receptionist', 'doctor', 'admin'), searchPatients);
router.post(
  '/',
  authorizeRoles('receptionist', 'admin'),
  [
    body('name').trim().isLength({ min: 2 }).withMessage('Patient name is required.'),
    body('phone').optional().trim(),
    body('email').optional({ checkFalsy: true }).isEmail().normalizeEmail(),
    validateRequest,
  ],
  registerPatientByDesk
);

router.get('/:id', authorizeRoles('patient', 'doctor', 'receptionist', 'admin'), getPatientById);

export default router;
