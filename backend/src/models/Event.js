import mongoose from 'mongoose';

export const EVENT_CATEGORIES = [
  'Technology',
  'Cultural',
  'Workshop',
  'Sports',
  'Seminar',
  'Hackathon',
  'Career',
  'Arts',
  'Science',
  'General',
];

export const EVENT_LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'All Levels'];

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [2500, 'Description cannot exceed 2500 characters'],
    },
    venue: {
      type: String,
      required: [true, 'Venue is required'],
      trim: true,
      maxlength: [160, 'Venue cannot exceed 160 characters'],
    },
    category: {
      type: String,
      trim: true,
      default: 'General',
      maxlength: 60,
      index: true,
    },
    level: {
      type: String,
      enum: EVENT_LEVELS,
      default: 'All Levels',
    },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 8,
        message: 'Maximum 8 tags are allowed',
      },
    },
    date: {
      type: Date,
      required: [true, 'Event date is required'],
      index: true,
    },
    endDate: {
      type: Date,
      default: null,
    },
    durationHours: {
      type: Number,
      default: 2,
      min: [0.5, 'Duration must be at least 0.5 hours'],
      max: [100, 'Duration cannot exceed 100 hours'],
    },
    registrationDeadline: {
      type: Date,
      required: [true, 'Registration deadline is required'],
      index: true,
    },
    maxCapacity: {
      type: Number,
      required: [true, 'Maximum capacity is required'],
      min: [1, 'Maximum capacity must be at least 1'],
      max: [50000, 'Maximum capacity cannot exceed 50000'],
      validate: {
        validator: Number.isInteger,
        message: 'Maximum capacity must be an integer',
      },
    },
    registeredCount: {
      type: Number,
      default: 0,
      min: [0, 'Registered count cannot be negative'],
    },
    rating: {
      type: Number,
      default: 4.8,
      min: 0,
      max: 5,
    },
    hostName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    status: {
      type: String,
      enum: ['active', 'cancelled'],
      default: 'active',
      index: true,
    },
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    allowCancellation: {
      type: Boolean,
      default: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    authorizedOrganizers: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: [],
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

eventSchema.index({ title: 'text', description: 'text', category: 'text', tags: 'text', venue: 'text' });

eventSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

const Event = mongoose.model('Event', eventSchema);
export default Event;
