import { Router } from 'express';
import {
  getAdminDashboard,
  getOrganizerDashboard,
  getStudentDashboard,
} from '../controllers/dashboardController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/student', authorize('student', 'admin', 'organizer'), getStudentDashboard);
router.get('/organizer', authorize('organizer', 'admin'), getOrganizerDashboard);
router.get('/admin', authorize('admin'), getAdminDashboard);

export default router;
