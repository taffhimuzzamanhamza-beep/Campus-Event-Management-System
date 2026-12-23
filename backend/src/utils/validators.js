import { z } from 'zod';
import { EVENT_LEVELS } from '../models/Event.js';

const dateString = z
  .string()
  .min(1, 'Date is required')
  .refine((val) => !Number.isNaN(Date.parse(val)), { message: 'Must be a valid date/time' });

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please provide a valid email address').max(120),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  department: z.string().trim().max(100).optional().default(''),
  year: z.string().trim().max(30).optional().default(''),
  rollNumber: z.string().trim().max(40).optional().default(''),
  phone: z.string().trim().max(30).optional().default(''),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  department: z.string().trim().max(100).optional(),
  year: z.string().trim().max(30).optional(),
  rollNumber: z.string().trim().max(40).optional(),
  phone: z.string().trim().max(30).optional(),
  bio: z.string().trim().max(400).optional(),
});

export const createEventSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2500),
  venue: z.string().trim().min(2, 'Venue is required').max(160),
  category: z.string().trim().min(2).max(60).optional().default('General'),
  level: z.enum(EVENT_LEVELS).optional().default('All Levels'),
  tags: z
    .array(z.string().trim().min(1).max(30))
    .max(8, 'Maximum 8 tags allowed')
    .optional()
    .default([]),
  date: dateString,
  endDate: z
    .string()
    .nullable()
    .optional()
    .refine((val) => !val || !Number.isNaN(Date.parse(val)), { message: 'Invalid end date' }),
  durationHours: z.coerce.number().min(0.5).max(100).optional().default(2),
  registrationDeadline: dateString,
  maxCapacity: z.coerce
    .number()
    .int('Maximum capacity must be a whole number')
    .min(1, 'Maximum capacity must be at least 1')
    .max(50000, 'Maximum capacity cannot exceed 50,000'),
  hostName: z.string().trim().max(120).optional().default(''),
  allowCancellation: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  authorizedOrganizers: z.array(z.string()).optional().default([]),
});

export const updateEventSchema = z.object({
  title: z.string().trim().min(3).max(140).optional(),
  description: z.string().trim().min(10).max(2500).optional(),
  venue: z.string().trim().min(2).max(160).optional(),
  category: z.string().trim().min(2).max(60).optional(),
  level: z.enum(EVENT_LEVELS).optional(),
  tags: z.array(z.string().trim().min(1).max(30)).max(8).optional(),
  date: dateString.optional(),
  endDate: z
    .string()
    .nullable()
    .optional()
    .refine((val) => !val || !Number.isNaN(Date.parse(val)), { message: 'Invalid end date' }),
  durationHours: z.coerce.number().min(0.5).max(100).optional(),
  registrationDeadline: dateString.optional(),
  maxCapacity: z.coerce
    .number()
    .int('Maximum capacity must be a whole number')
    .min(1, 'Maximum capacity must be at least 1')
    .max(50000)
    .optional(),
  hostName: z.string().trim().max(120).optional(),
  status: z.enum(['active', 'cancelled']).optional(),
  cancellationReason: z.string().trim().max(400).optional(),
  allowCancellation: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  authorizedOrganizers: z.array(z.string()).optional(),
});

export const cancelEventSchema = z.object({
  reason: z.string().trim().max(400).optional().default(''),
});

export const updateOrganizersSchema = z.object({
  authorizedOrganizers: z.array(z.string()).max(20),
});

export const updateRegistrationStatusSchema = z.object({
  status: z.enum(['registered', 'attended', 'completed']),
  certificateIssued: z.boolean().optional(),
  notes: z.string().trim().max(300).optional(),
});

export const createAdminUserSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  password: z.string().min(6).max(100),
  role: z.enum(['student', 'organizer', 'admin']),
  department: z.string().trim().max(100).optional().default(''),
  year: z.string().trim().max(30).optional().default(''),
  rollNumber: z.string().trim().max(40).optional().default(''),
  phone: z.string().trim().max(30).optional().default(''),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(['student', 'organizer', 'admin']),
  isActive: z.boolean().optional(),
});
