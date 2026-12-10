import { Router } from 'express';
import { body } from 'express-validator';
import {
  createMedicalRecord,
  getMedicalRecordById,
  listMedicalRecords,
} from '../controllers/medicalRecordController.js';
import { authorizeRoles, protect } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(protect);

router.get('/', authorizeRoles('patient', 'doctor', 'admin'), listMedicalRecords);
router.get('/:id', authorizeRoles('patient', 'doctor', 'admin'), getMedicalRecordById);

router.post(
  '/',
  authorizeRoles('doctor'),
  upload.array('attachments', 3),
  [
    body('patientId').isMongoId().withMessage('Valid patientId is required.'),
    body('diagnosis').trim().notEmpty().withMessage('Diagnosis is required.'),
    body('clinicalNotes').trim().notEmpty().withMessage('Clinical notes are required.'),
    validateRequest,
  ],
  createMedicalRecord
);

export default router;
