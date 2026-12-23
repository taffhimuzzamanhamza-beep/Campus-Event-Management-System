import User from '../models/User.js';
import Event from '../models/Event.js';
import { ApiError, asyncHandler } from '../utils/errors.js';
import { escapeRegex } from '../utils/eventHelpers.js';

// GET /api/admin/users
export const listUsers = asyncHandler(async (req, res) => {
  const { role = '', search = '' } = req.query;
  const filter = {};
  if (role && ['student', 'organizer', 'admin'].includes(role)) {
    filter.role = role;
  }
  if (search && String(search).trim()) {
    const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { department: regex }, { rollNumber: regex }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 }).limit(200);
  res.json({
    success: true,
    users: users.map((u) => u.toSafeJSON()),
  });
});

// GET /api/admin/organizers — list organizers & admins for assigning to events
export const listOrganizers = asyncHandler(async (_req, res) => {
  const users = await User.find({
    role: { $in: ['organizer', 'admin'] },
    isActive: true,
  })
    .sort({ role: -1, name: 1 })
    .select('name email role department avatarColor');

  res.json({
    success: true,
    organizers: users.map((u) => ({
      id: String(u._id),
      _id: String(u._id),
      name: u.name,
      email: u.email,
      role: u.role,
      department: u.department,
      avatarColor: u.avatarColor,
    })),
  });
});

// POST /api/admin/users — admin creates student, organizer, or admin account
export const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, department, year, rollNumber, phone } = req.body;
  const normalizedEmail = email.toLowerCase();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.', null, 'DUPLICATE_EMAIL');
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    name,
    email: normalizedEmail,
    passwordHash,
    role,
    department,
    year,
    rollNumber,
    phone,
  });

  res.status(201).json({
    success: true,
    message: `${role.charAt(0).toUpperCase() + role.slice(1)} account created successfully.`,
    user: user.toSafeJSON(),
  });
});

// PATCH /api/admin/users/:id/role
export const updateUserRole = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (String(user._id) === String(req.user._id) && req.body.role !== 'admin') {
    throw new ApiError(400, 'You cannot remove your own admin privileges.');
  }
  if (String(user._id) === String(req.user._id) && req.body.isActive === false) {
    throw new ApiError(400, 'You cannot deactivate your own account.');
  }

  user.role = req.body.role;
  if (req.body.isActive !== undefined) {
    user.isActive = req.body.isActive;
  }
  await user.save();

  // If demoted to student, remove from authorizedOrganizers lists
  if (user.role === 'student') {
    await Event.updateMany(
      { authorizedOrganizers: user._id },
      { $pull: { authorizedOrganizers: user._id } }
    );
  }

  res.json({
    success: true,
    message: 'User updated successfully.',
    user: user.toSafeJSON(),
  });
});
