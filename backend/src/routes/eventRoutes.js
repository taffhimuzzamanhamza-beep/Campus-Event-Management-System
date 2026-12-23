import { Router } from 'express';
import {
  cancelEvent,
  createEvent,
  deleteEvent,
  getEventById,
  listEvents,
  updateEvent,
  updateEventOrganizers,
} from '../controllers/eventController.js';
import {
  exportEventRegistrations,
  getEventRegistrations,
  registerForEvent,
  updateRegistrationStatus,
} from '../controllers/registrationController.js';
import { authenticate, authorize, optionalAuth } from '../middleware/auth.js';
import { validateBody, validateObjectId } from '../middleware/validate.js';
import {
  cancelEventSchema,
  createEventSchema,
  updateEventSchema,
  updateOrganizersSchema,
  updateRegistrationStatusSchema,
} from '../utils/validators.js';

const router = Router();

// Public event discovery (enriched with registration status when logged in)
router.get('/', optionalAuth, listEvents);
router.get('/:id', optionalAuth, validateObjectId('id', 'event'), getEventById);

// Create / Update / Cancel / Delete events (restricted to authorized users)
router.post(
  '/',
  authenticate,
  authorize('admin', 'organizer'),
  validateBody(createEventSchema),
  createEvent
);

router.put(
  '/:id',
  authenticate,
  authorize('admin', 'organizer'),
  validateObjectId('id', 'event'),
  validateBody(updateEventSchema),
  updateEvent
);

router.patch(
  '/:id/cancel',
  authenticate,
  authorize('admin', 'organizer'),
  validateObjectId('id', 'event'),
  validateBody(cancelEventSchema),
  cancelEvent
);

router.put(
  '/:id/organizers',
  authenticate,
  authorize('admin'),
  validateObjectId('id', 'event'),
  validateBody(updateOrganizersSchema),
  updateEventOrganizers
);

router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  validateObjectId('id', 'event'),
  deleteEvent
);

// Event registration & attendee management
router.post(
  '/:id/register',
  authenticate,
  authorize('student'),
  validateObjectId('id', 'event'),
  registerForEvent
);

router.get(
  '/:id/registrations',
  authenticate,
  authorize('admin', 'organizer'),
  validateObjectId('id', 'event'),
  getEventRegistrations
);

router.get(
  '/:id/registrations/export',
  authenticate,
  authorize('admin', 'organizer'),
  validateObjectId('id', 'event'),
  exportEventRegistrations
);

router.patch(
  '/:id/registrations/:regId/status',
  authenticate,
  authorize('admin', 'organizer'),
  validateObjectId('id', 'event'),
  validateObjectId('regId', 'registration'),
  validateBody(updateRegistrationStatusSchema),
  updateRegistrationStatus
);

export default router;
