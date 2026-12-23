import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { asyncHandler } from '../utils/errors.js';
import { computeEventMeta } from '../utils/eventHelpers.js';

// GET /api/dashboard/student
export const getStudentDashboard = asyncHandler(async (req, res) => {
  const now = new Date();
  const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [myRegs, upcomingEvents, unreadNotifications, newThisWeek] = await Promise.all([
    Registration.find({
      student: req.user._id,
      status: { $in: ['registered', 'attended', 'completed'] },
    }).populate('event'),
    Event.find({ status: 'active', date: { $gt: now } })
      .sort({ isFeatured: -1, date: 1 })
      .limit(8)
      .populate('createdBy', 'name email role'),
    Notification.countDocuments({ user: req.user._id, read: false }),
    Event.countDocuments({
      status: 'active',
      date: { $gt: now, $lte: weekFromNow },
    }),
  ]);

  let registeredEvents = 0;
  let completedEvents = 0;
  let learningHours = 0;
  let certificates = 0;
  const regMap = new Map();

  for (const r of myRegs) {
    if (!r.event) continue;
    registeredEvents += 1;
    regMap.set(String(r.event._id), r);

    const isCompleted =
      r.status === 'completed' || r.status === 'attended' || new Date(r.event.date) <= now;
    if (isCompleted && r.event.status !== 'cancelled') {
      completedEvents += 1;
      learningHours += Number(r.event.durationHours) || 2;
    }
    if (r.certificateIssued) {
      certificates += 1;
    }
  }

  const featuredEvents = upcomingEvents.map((ev) => {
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
    };
  });

  res.json({
    success: true,
    stats: {
      registeredEvents,
      completedEvents,
      learningHours: Math.round(learningHours * 10) / 10,
      certificates,
      newThisWeek,
      unreadNotifications,
    },
    featuredEvents,
  });
});

// GET /api/dashboard/organizer
export const getOrganizerDashboard = asyncHandler(async (req, res) => {
  const now = new Date();
  const filter =
    req.user.role === 'admin'
      ? {}
      : {
          $or: [{ createdBy: req.user._id }, { authorizedOrganizers: req.user._id }],
        };

  const events = await Event.find(filter)
    .sort({ date: 1 })
    .populate('createdBy', 'name email role')
    .populate('authorizedOrganizers', 'name email role department');

  const items = events.map((ev) => ({
    ...computeEventMeta(ev, now),
    canManage: true,
  }));

  const stats = items.reduce(
    (acc, ev) => {
      acc.totalEvents += 1;
      if (ev.lifecycleStatus === 'upcoming') acc.upcomingEvents += 1;
      if (ev.lifecycleStatus === 'past') acc.pastEvents += 1;
      if (ev.lifecycleStatus === 'cancelled') acc.cancelledEvents += 1;
      acc.totalRegistrations += ev.registeredCount;
      acc.totalCapacity += ev.maxCapacity;
      acc.availableSeats += ev.availableSeats;
      return acc;
    },
    {
      totalEvents: 0,
      upcomingEvents: 0,
      pastEvents: 0,
      cancelledEvents: 0,
      totalRegistrations: 0,
      totalCapacity: 0,
      availableSeats: 0,
    }
  );

  stats.fillRate =
    stats.totalCapacity > 0
      ? Math.round((stats.totalRegistrations / stats.totalCapacity) * 100)
      : 0;

  res.json({
    success: true,
    stats,
    events: items,
  });
});

// GET /api/dashboard/admin
export const getAdminDashboard = asyncHandler(async (_req, res) => {
  const now = new Date();

  const [
    totalEvents,
    upcomingEvents,
    pastEvents,
    cancelledEvents,
    totalStudents,
    totalOrganizers,
    totalAdmins,
    activeRegistrations,
    recentEvents,
    categoryStats,
  ] = await Promise.all([
    Event.countDocuments(),
    Event.countDocuments({ status: 'active', date: { $gt: now } }),
    Event.countDocuments({ status: 'active', date: { $lte: now } }),
    Event.countDocuments({ status: 'cancelled' }),
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'organizer' }),
    User.countDocuments({ role: 'admin' }),
    Registration.countDocuments({ status: { $in: ['registered', 'attended', 'completed'] } }),
    Event.find()
      .sort({ createdAt: -1 })
      .limit(8)
      .populate('createdBy', 'name email')
      .populate('authorizedOrganizers', 'name email'),
    Event.aggregate([
      {
        $group: {
          _id: '$category',
          events: { $sum: 1 },
          registrations: { $sum: '$registeredCount' },
          capacity: { $sum: '$maxCapacity' },
        },
      },
      { $sort: { registrations: -1 } },
    ]),
  ]);

  res.json({
    success: true,
    stats: {
      totalEvents,
      upcomingEvents,
      pastEvents,
      cancelledEvents,
      totalStudents,
      totalOrganizers,
      totalAdmins,
      activeRegistrations,
    },
    categoryStats,
    recentEvents: recentEvents.map((ev) => ({
      ...computeEventMeta(ev, now),
      canManage: true,
    })),
  });
});
