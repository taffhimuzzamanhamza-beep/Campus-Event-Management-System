import { Router } from 'express';
import {
  createUser,
  listOrganizers,
  listUsers,
  updateUserRole,
} from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateBody, validateObjectId } from '../middleware/validate.js';
import { createAdminUserSchema, updateUserRoleSchema } from '../utils/validators.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/organizers', listOrganizers);
router.get('/users', listUsers);
router.post('/users', validateBody(createAdminUserSchema), createUser);
router.patch(
  '/users/:id/role',
  validateObjectId('id', 'user'),
  validateBody(updateUserRoleSchema),
  updateUserRole
);

export default router;
