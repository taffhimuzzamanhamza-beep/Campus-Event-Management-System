import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import User from '../models/User.js';
import { ApiError, asyncHandler } from '../utils/errors.js';
import { canManageEvent, computeEventMeta, escapeRegex } from '../utils/eventHelpers.js';
import { createNotification } from '../utils/notifications.js';
import { buildCsv } from '../utils/csv.js';

// POST /api/events/:id/register — student registers for an upcoming event
export const registerForEvent = asyncHandler(async (req, res) => {
  if (req.user.role !== 'student') {
    throw new ApiError(403, 'Only student accounts can register for events.');
  }

  const eventId = req.params.id;
  const studentId = req.user._id;
  const now = new Date();

  const event = await Event.findById(eventId);
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  if (event.status === 'cancelled') {
    throw new ApiError(400, 'Registration is closed because this event has been cancelled.', null, 'EVENT_CANCELLED');
  }

  if (event.date <= now) {
    throw new ApiError(400, 'You cannot register for a past event.', null, 'EVENT_PAST');
  }

  if (event.registrationDeadline <= now) {
    throw new ApiError(
      400,
      'The registration deadline for this event has passed.',
      null,
      'DEADLINE_PASSED'
    );
  }

  const existing = await Registration.findOne({
    event: eventId,
    student: studentId,
    status: { $in: ['registered', 'attended', 'completed'] },
  });
  if (existing) {
    throw new ApiError(
      409,
      'You are already registered for this event.',
      null,
      'DUPLICATE_REGISTRATION'
    );
  }

  // Atomic seat reservation — prevents overbooking under concurrent requests
  const reservedEvent = await Event.findOneAndUpdate(
    {
      _id: eventId,
      status: 'active',
      date: { $gt: now },
      registrationDeadline: { $gt: now },
      $expr: { $lt: ['$registeredCount', '$maxCapacity'] },
    },
    { $inc: { registeredCount: 1 } },
    { new: true }
  );

  if (!reservedEvent) {
    const fresh = await Event.findById(eventId);
    if (!fresh) throw new ApiError(404, 'Event not found.');
    if (fresh.status === 'cancelled') {
      throw new ApiError(400, 'This event has been cancelled.', null, 'EVENT_CANCELLED');
    }
    if (fresh.date <= now) {
      throw new ApiError(400, 'This event has already taken place.', null, 'EVENT_PAST');
    }
    if (fresh.registrationDeadline <= now) {
      throw new ApiError(400, 'The registration deadline has passed.', null, 'DEADLINE_PASSED');
    }
    throw new ApiError(
      409,
      `Sorry, "${fresh.title}" is already full (${fresh.maxCapacity}/${fresh.maxCapacity} seats filled).`,
      null,
      'EVENT_FULL'
    );
  }

  let registration;
  try {
    registration = await Registration.create({
      event: eventId,
      student: studentId,
      status: 'registered',
      registeredAt: new Date(),
    });
  } catch (err) {
    // Roll back the reserved seat if registration insert fails (e.g., concurrent duplicate)
    await Event.findOneAndUpdate(
      { _id: eventId, registeredCount: { $gt: 0 } },
      { $inc: { registeredCount: -1 } }
    );
    throw err;
  }

  await createNotification({
    user: studentId,
    title: 'Registration Confirmed',
    message: `Your seat is confirmed for "${reservedEvent.title}" at ${reservedEvent.venue}.`,
    type: 'registration',
    event: reservedEvent._id,
  });

  res.status(201).json({
    success: true,
    message: `Successfully registered for "${reservedEvent.title}".`,
    registration,
    event: computeEventMeta(reservedEvent),
  });
});

// GET /api/registrations/my — current student's registrations only
export const getMyRegistrations = asyncHandler(async (req, res) => {
  const { status = 'all' } = req.query;
  const filter = { student: req.user._id };
  if (status && status !== 'all') {
    filter.status = status;
  }

  const registrations = await Registration.find(filter)
    .sort({ registeredAt: -1 })
    .populate({
      path: 'event',
      populate: { path: 'createdBy', select: 'name email' },
    });

  const now = new Date();
  const items = registrations
    .filter((r) => r.event)
    .map((r) => {
      const eventMeta = computeEventMeta(r.event, now);
      const canCancel =
        r.status === 'registered' &&
        (eventMeta.isCancelled ||
          (eventMeta.allowCancellation && !eventMeta.isPast && !eventMeta.isDeadlinePassed));

      return {
        _id: r._id,
        id: String(r._id),
        status: r.status,
        certificateIssued: r.certificateIssued,
        registeredAt: r.registeredAt,
        cancelledAt: r.cancelledAt,
        attendedAt: r.attendedAt,
        notes: r.notes,
        canCancel,
        event: eventMeta,
      };
    });

  res.json({
    success: true,
    registrations: items,
  });
});

// GET /api/registrations/:id — strict ownership check
export const getRegistrationById = asyncHandler(async (req, res) => {
  const reg = await Registration.findById(req.params.id)
    .populate('student', 'name email department year rollNumber')
    .populate('event');

  if (!reg) {
    throw new ApiError(404, 'Registration not found.');
  }

  const isOwner = String(reg.student._id) === String(req.user._id);
  const isAuthorizedManager = canManageEvent(req.user, reg.event);

  if (!isOwner && !isAuthorizedManager) {
    throw new ApiError(403, 'You are not authorized to view this registration.');
  }

  res.json({
    success: true,
    registration: {
      ...reg.toObject(),
      event: reg.event ? computeEventMeta(reg.event) : null,
    },
  });
});

// DELETE /api/registrations/:id — cancel a registration when permitted
export const cancelRegistration = asyncHandler(async (req, res) => {
  const reg = await Registration.findById(req.params.id).populate('event');
  if (!reg) {
    throw new ApiError(404, 'Registration not found.');
  }

  const isOwner = String(reg.student) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'You can only cancel your own registration.');
  }

  if (reg.status === 'cancelled') {
    throw new ApiError(400, 'This registration has already been cancelled.');
  }

  if (reg.status === 'attended' || reg.status === 'completed') {
    throw new ApiError(400, 'Cannot cancel a registration that is already marked attended or completed.');
  }

  const event = reg.event;
  const now = new Date();

  if (event && !isAdmin && event.status !== 'cancelled') {
    if (!event.allowCancellation) {
      throw new ApiError(400, 'Cancellation is not permitted for this event.', null, 'CANCELLATION_DISABLED');
    }
    if (event.date <= now) {
      throw new ApiError(400, 'Cannot cancel registration after the event has started.', null, 'EVENT_STARTED');
    }
    if (event.registrationDeadline <= now) {
      throw new ApiError(
        400,
        'Cannot cancel registration after the registration deadline has passed.',
        null,
        'DEADLINE_PASSED'
      );
    }
  }

  // Atomic state transition prevents double-decrementing registeredCount
  const updated = await Registration.findOneAndUpdate(
    { _id: reg._id, status: 'registered' },
    { $set: { status: 'cancelled', cancelledAt: new Date() } },
    { new: true }
  );

  if (!updated) {
    throw new ApiError(409, 'This registration could not be cancelled because its status already changed.');
  }

  let updatedEvent = null;
  if (event) {
    updatedEvent = await Event.findOneAndUpdate(
      { _id: event._id, registeredCount: { $gt: 0 } },
      { $inc: { registeredCount: -1 } },
      { new: true }
    );
  }

  await createNotification({
    user: reg.student,
    title: 'Registration Cancelled',
    message: event
      ? `Your registration for "${event.title}" has been cancelled.`
      : 'Your event registration has been cancelled.',
    type: 'info',
    event: event?._id || null,
  });

  res.json({
    success: true,
    message: 'Registration cancelled successfully.',
    registration: updated,
    ...(updatedEvent ? { event: computeEventMeta(updatedEvent) } : {}),
  });
});

// GET /api/events/:id/registrations — authorized organizer or admin only
export const getEventRegistrations = asyncHandler(async (req, res) => {
  const { search = '', status = 'active' } = req.query;

  const event = await Event.findById(req.params.id)
    .populate('createdBy', 'name email role')
    .populate('authorizedOrganizers', 'name email role department');

  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  if (!canManageEvent(req.user, event)) {
    throw new ApiError(
      403,
      'You are not authorized to view registrations for this event.',
      null,
      'FORBIDDEN_EVENT_ACCESS'
    );
  }

  const filter = { event: event._id };
  if (status === 'active') {
    filter.status = { $in: ['registered', 'attended', 'completed'] };
  } else if (status && status !== 'all') {
    filter.status = status;
  }

  if (search && String(search).trim()) {
    const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
    const matchingUsers = await User.find({
      $or: [{ name: regex }, { email: regex }, { rollNumber: regex }, { department: regex }],
    }).select('_id');
    filter.student = { $in: matchingUsers.map((u) => u._id) };
  }

  const [registrations, breakdownAgg] = await Promise.all([
    Registration.find(filter)
      .sort({ registeredAt: -1 })
      .populate('student', 'name email department year rollNumber phone avatarColor'),
    Registration.aggregate([
      { $match: { event: event._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const statusBreakdown = {
    registered: 0,
    attended: 0,
    completed: 0,
    cancelled: 0,
  };
  for (const row of breakdownAgg) {
    statusBreakdown[row._id] = row.count;
  }

  const meta = computeEventMeta(event);

  res.json({
    success: true,
    event: {
      ...meta,
      totalRegistrations: meta.registeredCount,
      statusBreakdown,
    },
    registrations: registrations.map((r) => ({
      _id: r._id,
      id: String(r._id),
      status: r.status,
      certificateIssued: r.certificateIssued,
      registeredAt: r.registeredAt,
      cancelledAt: r.cancelledAt,
      attendedAt: r.attendedAt,
      notes: r.notes,
      student: r.student,
    })),
  });
});

// PATCH /api/events/:id/registrations/:regId/status — mark attended/completed/certificate
export const updateRegistrationStatus = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  if (!canManageEvent(req.user, event)) {
    throw new ApiError(403, 'You are not authorized to manage registrations for this event.');
  }

  const reg = await Registration.findOne({ _id: req.params.regId, event: event._id }).populate(
    'student',
    'name email'
  );
  if (!reg) {
    throw new ApiError(404, 'Registration not found for this event.');
  }
  if (reg.status === 'cancelled') {
    throw new ApiError(400, 'Cannot update status of a cancelled registration.');
  }

  const prevCert = reg.certificateIssued;
  reg.status = req.body.status;
  if (req.body.status === 'attended' || req.body.status === 'completed') {
    reg.attendedAt = reg.attendedAt || new Date();
  }
  if (req.body.certificateIssued !== undefined) {
    reg.certificateIssued = req.body.certificateIssued;
  }
  if (req.body.notes !== undefined) {
    reg.notes = req.body.notes;
  }
  await reg.save();

  if (!prevCert && reg.certificateIssued) {
    await createNotification({
      user: reg.student._id,
      title: 'Certificate Issued!',
      message: `Your participation certificate for "${event.title}" is now available.`,
      type: 'success',
      event: event._id,
    });
  }

  res.json({
    success: true,
    message: 'Attendee status updated.',
    registration: reg,
  });
});

// GET /api/events/:id/registrations/export — CSV export
export const exportEventRegistrations = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  if (!canManageEvent(req.user, event)) {
    throw new ApiError(403, 'You are not authorized to export registrations for this event.');
  }

  const registrations = await Registration.find({
    event: event._id,
    status: { $in: ['registered', 'attended', 'completed'] },
  })
    .sort({ registeredAt: 1 })
    .populate('student', 'name email department year rollNumber phone');

  const csv = buildCsv(
    [
      { label: 'Name', get: (r) => r.student?.name || '' },
      { label: 'Email', get: (r) => r.student?.email || '' },
      { label: 'Roll Number', get: (r) => r.student?.rollNumber || '' },
      { label: 'Department', get: (r) => r.student?.department || '' },
      { label: 'Year', get: (r) => r.student?.year || '' },
      { label: 'Phone', get: (r) => r.student?.phone || '' },
      { label: 'Status', get: (r) => r.status },
      { label: 'Certificate Issued', get: (r) => (r.certificateIssued ? 'Yes' : 'No') },
      { label: 'Registered At', get: (r) => new Date(r.registeredAt).toISOString() },
    ],
    registrations
  );

  const safeSlug = event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'event';
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${safeSlug}-attendees.csv"`);
  res.send(csv);
});
