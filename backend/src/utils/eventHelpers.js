import mongoose from 'mongoose';

export function isValidObjectId(id) {
  return typeof id === 'string' && mongoose.Types.ObjectId.isValid(id) && new mongoose.Types.ObjectId(id).toString() === id;
}

export function canManageEvent(user, event) {
  if (!user || !event) return false;
  if (user.role === 'admin') return true;
  if (user.role !== 'organizer') return false;

  const userId = String(user._id);
  const creatorId = event.createdBy?._id ? String(event.createdBy._id) : String(event.createdBy);
  if (creatorId === userId) return true;

  const orgIds = (event.authorizedOrganizers || []).map((o) =>
    o && o._id ? String(o._id) : String(o)
  );
  return orgIds.includes(userId);
}

export function computeEventMeta(eventDoc, now = new Date()) {
  const event = typeof eventDoc.toObject === 'function' ? eventDoc.toObject() : { ...eventDoc };
  const eventDate = new Date(event.date);
  const deadline = new Date(event.registrationDeadline);
  const registeredCount = Math.max(0, Number(event.registeredCount) || 0);
  const maxCapacity = Math.max(1, Number(event.maxCapacity) || 1);
  const availableSeats = Math.max(0, maxCapacity - registeredCount);
  const isPast = eventDate <= now;
  const isDeadlinePassed = deadline <= now;
  const isFull = availableSeats === 0;
  const isCancelled = event.status === 'cancelled';

  let lifecycleStatus = 'upcoming';
  if (isCancelled) {
    lifecycleStatus = 'cancelled';
  } else if (isPast) {
    lifecycleStatus = 'past';
  }

  let registrationStatus = 'open';
  if (isCancelled) {
    registrationStatus = 'cancelled';
  } else if (isPast) {
    registrationStatus = 'past';
  } else if (isDeadlinePassed) {
    registrationStatus = 'deadline_passed';
  } else if (isFull) {
    registrationStatus = 'full';
  }

  return {
    ...event,
    registeredCount,
    maxCapacity,
    availableSeats,
    lifecycleStatus,
    registrationStatus,
    isPast,
    isDeadlinePassed,
    isFull,
    isCancelled,
  };
}

export function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
