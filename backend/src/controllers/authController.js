import User from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { ApiError, asyncHandler } from '../utils/errors.js';
import { createNotification } from '../utils/notifications.js';

// POST /api/auth/register — public student registration (role is always 'student')
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, department, year, rollNumber, phone } = req.body;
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
    role: 'student',
    department,
    year,
    rollNumber,
    phone,
  });

  await createNotification({
    user: user._id,
    title: 'Welcome to UniEvents!',
    message: 'Your student account is ready. Browse upcoming campus events and reserve your seat.',
    type: 'info',
  });

  const token = signToken(user);
  res.status(201).json({
    success: true,
    message: 'Registration successful.',
    token,
    user: user.toSafeJSON(),
  });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.', null, 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact an administrator.');
  }

  const token = signToken(user);
  res.json({
    success: true,
    message: 'Login successful.',
    token,
    user: user.toSafeJSON(),
  });
});

// GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user.toSafeJSON(),
  });
});

// PUT /api/auth/me
export const updateMe = asyncHandler(async (req, res) => {
  const allowed = ['name', 'department', 'year', 'rollNumber', 'phone', 'bio'];
  for (const field of allowed) {
    if (req.body[field] !== undefined) {
      req.user[field] = req.body[field];
    }
  }
  await req.user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: req.user.toSafeJSON(),
  });
});
