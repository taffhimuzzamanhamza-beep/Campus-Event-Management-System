import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { computeEventMeta, canManageEvent, isValidObjectId } from '../src/utils/eventHelpers.js';
import { buildCsv, escapeCsvCell } from '../src/utils/csv.js';
import { createEventSchema, registerSchema } from '../src/utils/validators.js';

console.log('Running unit & validation checks...');

// 1. ObjectId validation
assert.equal(isValidObjectId('507f1f77bcf86cd799439011'), true);
assert.equal(isValidObjectId('not-an-id'), false);
assert.equal(isValidObjectId('123'), false);

// 2. Event metadata computation
const futureDate = new Date(Date.now() + 5 * 86400_000);
const futureDeadline = new Date(Date.now() + 3 * 86400_000);
const pastDate = new Date(Date.now() - 2 * 86400_000);
const pastDeadline = new Date(Date.now() - 1 * 86400_000);

const openEvent = computeEventMeta({
  date: futureDate,
  registrationDeadline: futureDeadline,
  maxCapacity: 50,
  registeredCount: 12,
  status: 'active',
});
assert.equal(openEvent.availableSeats, 38);
assert.equal(openEvent.registrationStatus, 'open');
assert.equal(openEvent.lifecycleStatus, 'upcoming');

const fullEvent = computeEventMeta({
  date: futureDate,
  registrationDeadline: futureDeadline,
  maxCapacity: 2,
  registeredCount: 2,
  status: 'active',
});
assert.equal(fullEvent.availableSeats, 0);
assert.equal(fullEvent.registrationStatus, 'full');
assert.equal(fullEvent.isFull, true);

const deadlineEvent = computeEventMeta({
  date: futureDate,
  registrationDeadline: pastDeadline,
  maxCapacity: 50,
  registeredCount: 5,
  status: 'active',
});
assert.equal(deadlineEvent.registrationStatus, 'deadline_passed');

const pastEvent = computeEventMeta({
  date: pastDate,
  registrationDeadline: pastDeadline,
  maxCapacity: 50,
  registeredCount: 10,
  status: 'active',
});
assert.equal(pastEvent.lifecycleStatus, 'past');
assert.equal(pastEvent.registrationStatus, 'past');

const cancelledEvent = computeEventMeta({
  date: futureDate,
  registrationDeadline: futureDeadline,
  maxCapacity: 50,
  registeredCount: 5,
  status: 'cancelled',
});
assert.equal(cancelledEvent.lifecycleStatus, 'cancelled');
assert.equal(cancelledEvent.registrationStatus, 'cancelled');

// 3. Organizer authorization rules
const adminId = new mongoose.Types.ObjectId();
const orgAId = new mongoose.Types.ObjectId();
const orgBId = new mongoose.Types.ObjectId();
const studentId = new mongoose.Types.ObjectId();

const ev = { createdBy: adminId, authorizedOrganizers: [orgAId] };
assert.equal(canManageEvent({ _id: adminId, role: 'admin' }, ev), true);
assert.equal(canManageEvent({ _id: orgAId, role: 'organizer' }, ev), true);
assert.equal(canManageEvent({ _id: orgBId, role: 'organizer' }, ev), false);
assert.equal(canManageEvent({ _id: studentId, role: 'student' }, ev), false);
assert.equal(canManageEvent({ _id: orgBId, role: 'organizer' }, { createdBy: orgBId, authorizedOrganizers: [] }), true);

// 4. Zod validation checks
assert.equal(
  createEventSchema.safeParse({
    title: 'AI Lab',
    description: 'Hands-on AI workshop for undergraduates.',
    venue: 'Lab 1',
    date: futureDate.toISOString(),
    registrationDeadline: futureDeadline.toISOString(),
    maxCapacity: 30,
  }).success,
  true
);
assert.equal(
  createEventSchema.safeParse({
    title: 'AI',
    description: 'Short',
    venue: '',
    date: 'bad',
    registrationDeadline: 'bad',
    maxCapacity: 0,
  }).success,
  false
);
assert.equal(
  registerSchema.safeParse({
    name: 'Test Student',
    email: 'test@campus.edu',
    password: 'password123',
  }).success,
  true
);

// 5. CSV formula injection sanitization
assert.equal(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
const csv = buildCsv(
  [
    { label: 'Name', get: (r) => r.name },
    { label: 'Email', get: (r) => r.email },
  ],
  [{ name: 'Alice, Jr.', email: 'alice@campus.edu' }]
);
assert.equal(csv, 'Name,Email\r\n"Alice, Jr.",alice@campus.edu');

// 6. Verify Express app boots & responds to /api/health and invalid ID error handling
const server = app.listen(0, '127.0.0.1');
await new Promise((resolve) => server.once('listening', resolve));
const { port } = server.address();
const base = `http://127.0.0.1:${port}`;

try {
  const healthRes = await fetch(`${base}/api/health`);
  assert.equal(healthRes.status, 200);
  const healthJson = await healthRes.json();
  assert.equal(healthJson.success, true);
  assert.equal(healthJson.status, 'ok');

  const invalidIdRes = await fetch(`${base}/api/events/not-a-valid-mongo-id`);
  assert.equal(invalidIdRes.status, 400);
  const invalidIdJson = await invalidIdRes.json();
  assert.equal(invalidIdJson.code, 'INVALID_ID');

  const unauthRes = await fetch(`${base}/api/registrations/my`);
  assert.equal(unauthRes.status, 401);

  const notFoundRes = await fetch(`${base}/api/does-not-exist`);
  assert.equal(notFoundRes.status, 404);

  console.log('ALL checks passed: health, invalid ID, auth guard, 404, event meta, RBAC, Zod, CSV.');
} finally {
  server.close();
}
