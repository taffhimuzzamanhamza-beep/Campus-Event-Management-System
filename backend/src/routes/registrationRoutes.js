import { Router } from 'express';
import {
  cancelRegistration,
  getMyRegistrations,
  getRegistrationById,
} from '../controllers/registrationController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validate.js';

const router = Router();

router.use(authenticate);

// Student's own registrations (must be declared before /:id)
router.get('/my', authorize('student', 'admin', 'organizer'), getMyRegistrations);
router.get('/:id', validateObjectId('id', 'registration'), getRegistrationById);
router.delete('/:id', validateObjectId('id', 'registration'), cancelRegistration);

export default router;
