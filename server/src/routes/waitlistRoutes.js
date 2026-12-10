import { Router } from 'express';
import { body } from 'express-validator';
import { acceptOffer, getMyWaitlist, joinWaitlist, rejectOffer } from '../controllers/waitlistController.js';
import { authorizeRoles, protect } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(protect, authorizeRoles('patient'));

router.get('/my', getMyWaitlist);
router.post(
  '/',
  [
    body('doctorId').isMongoId().withMessage('Valid doctorId is required.'),
    body('preferredDate').trim().notEmpty().withMessage('preferredDate is required.'),
    validateRequest,
  ],
  joinWaitlist
);
router.post('/:id/accept', acceptOffer);
router.post('/:id/reject', rejectOffer);

export default router;
