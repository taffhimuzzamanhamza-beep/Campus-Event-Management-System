import Event, { EVENT_CATEGORIES } from '../models/Event.js';
import Registration from '../models/Registration.js';
import User from '../models/User.js';
import { ApiError, asyncHandler } from '../utils/errors.js';
import { canManageEvent, computeEventMeta, escapeRegex, isValidObjectId } from '../utils/eventHelpers.js';
import { createBulkNotifications } from '../utils/notifications.js';

async function resolveOrganizerIds(rawIds = [], fallbackCreatorId = null) {
  const cleaned = [...new Set(rawIds.map((id) => String(id).trim()).filter(Boolean))];
  if (cleaned.length > 0) {
    for (const id of cleaned) {
      if (!isValidObjectId(id)) {
        throw new ApiError(400, `Invalid organizer ID format: "${id}".`, null, 'INVALID_ID');
      }
    }
    const validUsers = await User.find({
      _id: { $in: cleaned },
      role: { $in: ['organizer', 'admin'] },
      isActive: true,
    }).select('_id');
    if (validUsers.length !== cleaned.length) {
      throw new ApiError(
        400,
        'One or more assigned organizers were not found or do not have organizer/admin role.'
      );
    }
  }
  if (fallbackCreatorId && !cleaned.includes(String(fallbackCreatorId))) {
    cleaned.push(String(fallbackCreatorId));
  }
  return cleaned;
}

function validateEventDates({ date, endDate, registrationDeadline, isCreate = false }) {
  const now = new Date();
  const eventDate = new Date(date);
  const deadline = new Date(registrationDeadline);

  if (Number.isNaN(eventDate.getTime())) {
    throw new ApiError(400, 'Invalid event date.');
  }
  if (Number.isNaN(deadline.getTime())) {
    throw new ApiError(400, 'Invalid registration deadline.');
  }
  if (isCreate && eventDate <= now) {
    throw new ApiError(400, 'Event date must be in the future.');
  }
  if (deadline > eventDate) {
    throw new ApiError(400, 'Registration deadline must be on or before the event date.');
  }
  if (endDate) {
    const end = new Date(endDate);
    if (Number.isNaN(end.getTime())) {
      throw new ApiError(400, 'Invalid event end date.');
    }
    if (end < eventDate) {
      throw new ApiError(400, 'Event end date/time cannot be before the start date/time.');
    }
  }
}

// POST /api/events — admin or organizer
export const createEvent = asyncHandler(async (req, res) => {
  const payload = req.body;
  validateEventDates({
    date: payload.date,
    endDate: payload.endDate,
    registrationDeadline: payload.registrationDeadline,
    isCreate: true,
  });

  const creatorId = req.user._id;
  const authorizedOrganizers = await resolveOrganizerIds(
    payload.authorizedOrganizers || [],
    req.user.role === 'organizer' ? creatorId : null
  );

  // Only admins can toggle featured flag directly
  const isFeatured = req.user.role === 'admin' ? Boolean(payload.isFeatured) : false;

  const event = await Event.create({
    title: payload.title,
    description: payload.description,
    venue: payload.venue,
    category: payload.category || 'General',
    level: payload.level || 'All Levels',
    tags: (payload.tags || []).map((t) => t.trim()).filter(Boolean),
    date: new Date(payload.date),
    endDate: payload.endDate ? new Date(payload.endDate) : null,
    durationHours: payload.durationHours ?? 2,
    registrationDeadline: new Date(payload.registrationDeadline),
    maxCapacity: payload.maxCapacity,
    registeredCount: 0,
    hostName: payload.hostName || req.user.name,
    allowCancellation: payload.allowCancellation ?? true,
    isFeatured,
    createdBy: creatorId,
    authorizedOrganizers,
  });

  const populated = await Event.findById(event._id)
    .populate('createdBy', 'name email role')
    .populate('authorizedOrganizers', 'name email role department');

  if (authorizedOrganizers.length > 0) {
    const notifyTargets = authorizedOrganizers.filter((id) => String(id) !== String(req.user._id));
    if (notifyTargets.length > 0) {
      await createBulkNotifications(notifyTargets, {
        title: 'Assigned as Event Organizer',
        message: `You have been authorized to manage "${event.title}".`,
        type: 'event',
        event: event._id,
      });
    }
  }

  res.status(201).json({
    success: true,
    message: 'Event created successfully.',
    event: {
      ...computeEventMeta(populated),
      canManage: true,
    },
  });
});

// GET /api/events — public list with search, category, date, status, pagination
export const listEvents = asyncHandler(async (req, res) => {
  const {
    search = '',
    category = '',
    level = '',
    date = '',
    from = '',
    to = '',
    status = 'all',
    featured = '',
    sort = 'date_asc',
    page = '1',
    limit = '50',
  } = req.query;

  const now = new Date();
  const filter = {};

  if (search && String(search).trim()) {
    const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [
      { title: regex },
      { description: regex },
      { category: regex },
      { venue: regex },
      { hostName: regex },
      { tags: regex },
    ];
  }

  if (category && category !== 'All') {
    filter.category = new RegExp(`^${escapeRegex(String(category).trim())}$`, 'i');
  }

  if (level && level !== 'All') {
    filter.level = String(level).trim();
  }

  if (featured === 'true') {
    filter.isFeatured = true;
  }

  // Status filter: upcoming | past | cancelled | active | all
  if (status === 'upcoming') {
    filter.status = 'active';
    filter.date = { ...filter.date, $gt: now };
  } else if (status === 'past') {
    filter.status = 'active';
    filter.date = { ...filter.date, $lte: now };
  } else if (status === 'cancelled') {
    filter.status = 'cancelled';
  } else if (status === 'active') {
    filter.status = 'active';
  }

  // Single-day date filter (YYYY-MM-DD)
  if (date && String(date).trim()) {
    const parsed = new Date(String(date).trim());
    if (Number.isNaN(parsed.getTime())) {
      throw new ApiError(400, 'Invalid date filter parameter.');
    }
    const dayStart = new Date(parsed);
    dayStart.setUTCHours(0, 0, 0, 0);
    const dayEnd = new Date(parsed);
    dayEnd.setUTCHours(23, 59, 59, 999);
    filter.date = { ...filter.date, $gte: dayStart, $lte: dayEnd };
  } else {
    if (from && String(from).trim()) {
      const fromDate = new Date(String(from).trim());
      if (Number.isNaN(fromDate.getTime())) {
        throw new ApiError(400, 'Invalid "from" date filter.');
      }
      filter.date = { ...filter.date, $gte: fromDate };
    }
    if (to && String(to).trim()) {
      const toDate = new Date(String(to).trim());
      if (Number.isNaN(toDate.getTime())) {
        throw new ApiError(400, 'Invalid "to" date filter.');
      }
      toDate.setUTCHours(23, 59, 59, 999);
      filter.date = { ...filter.date, $lte: toDate };
    }
  }

  const sortMap = {
    date_asc: { date: 1 },
    date_desc: { date: -1 },
    newest: { createdAt: -1 },
    popular: { registeredCount: -1, date: 1 },
  };
  const sortObj = sortMap[sort] || { date: 1 };

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
  const skip = (pageNum - 1) * limitNum;

  const [events, total, categoriesInDb] = await Promise.all([
    Event.find(filter)
      .sort(sortObj)
      .skip(skip)
      .limit(limitNum)
      .populate('createdBy', 'name email role')
      .populate('authorizedOrganizers', 'name email role department'),
    Event.countDocuments(filter),
    Event.distinct('category'),
  ]);

  let regMap = new Map();
  if (req.user && req.user.role === 'student' && events.length > 0) {
    const regs = await Registration.find({
      student: req.user._id,
      event: { $in: events.map((e) => e._id) },
      status: { $in: ['registered', 'attended', 'completed'] },
    }).select('event status _id certificateIssued');
    for (const r of regs) {
      regMap.set(String(r.event), r);
    }
  }

  const items = events.map((ev) => {
    const meta = computeEventMeta(ev, now);
    const myReg = regMap.get(String(ev._id));
    return {
      ...meta,
      isRegistered: Boolean(myReg),
      myRegistration: myReg
        ? {
            id: String(myReg._id),
            status: myReg.status,
            certificateIssued: myReg.certificateIssued,
          }
        : null,
      canManage: canManageEvent(req.user, ev),
    };
  });

  const categories = [...new Set([...EVENT_CATEGORIES, ...categoriesInDb])].sort();

  res.json({
    success: true,
    events: items,
    categories,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum),
    },
  });
});

// GET /api/events/:id
export const getEventById = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id)
    .populate('createdBy', 'name email role department')
    .populate('authorizedOrganizers', 'name email role department');

  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  let myRegistration = null;
  if (req.user && req.user.role === 'student') {
    const reg = await Registration.findOne({
      event: event._id,
      student: req.user._id,
      status: { $in: ['registered', 'attended', 'completed'] },
    });
    if (reg) {
      myRegistration = {
        id: String(reg._id),
        status: reg.status,
        registeredAt: reg.registeredAt,
        certificateIssued: reg.certificateIssued,
      };
    }
  }

  res.json({
    success: true,
    event: {
      ...computeEventMeta(event),
      isRegistered: Boolean(myRegistration),
      myRegistration,
      canManage: canManageEvent(req.user, event),
    },
  });
});

// PUT /api/events/:id — admin or authorized organizer
export const updateEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  if (!canManageEvent(req.user, event)) {
    throw new ApiError(
      403,
      'You are not authorized to manage this event. Only admins or assigned organizers can update it.',
      null,
      'FORBIDDEN_EVENT_ACCESS'
    );
  }

  const updates = req.body;
  const nextDate = updates.date ? new Date(updates.date) : event.date;
  const nextDeadline = updates.registrationDeadline
    ? new Date(updates.registrationDeadline)
    : event.registrationDeadline;
  const nextEndDate =
    updates.endDate === null
      ? null
      : updates.endDate !== undefined
        ? new Date(updates.endDate)
        : event.endDate;

  validateEventDates({
    date: nextDate,
    endDate: nextEndDate,
    registrationDeadline: nextDeadline,
    isCreate: false,
  });

  if (updates.maxCapacity !== undefined && updates.maxCapacity < event.registeredCount) {
    throw new ApiError(
      400,
      `Maximum capacity (${updates.maxCapacity}) cannot be less than current registered count (${event.registeredCount}).`,
      null,
      'CAPACITY_BELOW_REGISTERED'
    );
  }

  const scalarFields = [
    'title',
    'description',
    'venue',
    'category',
    'level',
    'durationHours',
    'maxCapacity',
    'hostName',
    'allowCancellation',
    'cancellationReason',
  ];
  for (const field of scalarFields) {
    if (updates[field] !== undefined) {
      event[field] = updates[field];
    }
  }
  if (updates.tags !== undefined) {
    event.tags = updates.tags.map((t) => t.trim()).filter(Boolean);
  }
  event.date = nextDate;
  event.registrationDeadline = nextDeadline;
  event.endDate = nextEndDate;

  if (req.user.role === 'admin' && updates.isFeatured !== undefined) {
    event.isFeatured = updates.isFeatured;
  }

  const wasCancelled = event.status === 'cancelled';
  if (updates.status !== undefined) {
    event.status = updates.status;
  }

  // Only admins can reassign authorizedOrganizers via update
  if (req.user.role === 'admin' && updates.authorizedOrganizers !== undefined) {
    event.authorizedOrganizers = await resolveOrganizerIds(updates.authorizedOrganizers);
  }

  await event.save();

  if (!wasCancelled && event.status === 'cancelled') {
    const activeRegs = await Registration.find({
      event: event._id,
      status: 'registered',
    }).select('student');
    await createBulkNotifications(
      activeRegs.map((r) => r.student),
      {
        title: 'Event Cancelled',
        message: `"${event.title}" has been cancelled.${event.cancellationReason ? ` Reason: ${event.cancellationReason}` : ''}`,
        type: 'warning',
        event: event._id,
      }
    );
  }

  const populated = await Event.findById(event._id)
    .populate('createdBy', 'name email role')
    .populate('authorizedOrganizers', 'name email role department');

  res.json({
    success: true,
    message: 'Event updated successfully.',
    event: {
      ...computeEventMeta(populated),
      canManage: true,
    },
  });
});

// PATCH /api/events/:id/cancel — admin or authorized organizer
export const cancelEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  if (!canManageEvent(req.user, event)) {
    throw new ApiError(
      403,
      'You are not authorized to cancel this event.',
      null,
      'FORBIDDEN_EVENT_ACCESS'
    );
  }

  if (event.status === 'cancelled') {
    throw new ApiError(400, 'This event is already cancelled.');
  }

  event.status = 'cancelled';
  event.cancellationReason = req.body.reason || 'Cancelled by organizer';
  await event.save();

  const activeRegs = await Registration.find({
    event: event._id,
    status: 'registered',
  }).select('student');

  if (activeRegs.length > 0) {
    await createBulkNotifications(
      activeRegs.map((r) => r.student),
      {
        title: 'Event Cancelled',
        message: `"${event.title}" has been cancelled.${event.cancellationReason ? ` Reason: ${event.cancellationReason}` : ''}`,
        type: 'warning',
        event: event._id,
      }
    );
  }

  res.json({
    success: true,
    message: 'Event cancelled successfully. Registered students have been notified.',
    event: {
      ...computeEventMeta(event),
      canManage: true,
    },
  });
});

// PUT /api/events/:id/organizers — admin only
export const updateEventOrganizers = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  const prevIds = new Set((event.authorizedOrganizers || []).map((id) => String(id)));
  const resolved = await resolveOrganizerIds(req.body.authorizedOrganizers || []);
  event.authorizedOrganizers = resolved;
  await event.save();

  const newlyAdded = resolved.filter((id) => !prevIds.has(String(id)));
  if (newlyAdded.length > 0) {
    await createBulkNotifications(newlyAdded, {
      title: 'Assigned to Event',
      message: `You are now authorized to manage "${event.title}".`,
      type: 'event',
      event: event._id,
    });
  }

  const populated = await Event.findById(event._id)
    .populate('createdBy', 'name email role')
    .populate('authorizedOrganizers', 'name email role department');

  res.json({
    success: true,
    message: 'Authorized organizers updated successfully.',
    event: {
      ...computeEventMeta(populated),
      canManage: true,
    },
  });
});

// DELETE /api/events/:id — admin only
export const deleteEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) {
    throw new ApiError(404, 'Event not found.');
  }

  await Registration.deleteMany({ event: event._id });
  await Event.deleteOne({ _id: event._id });

  res.json({
    success: true,
    message: 'Event and its registrations deleted successfully.',
  });
});
