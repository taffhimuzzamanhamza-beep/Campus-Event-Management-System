import mongoose from 'mongoose';

const registrationSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['registered', 'attended', 'completed', 'cancelled'],
      default: 'registered',
      index: true,
    },
    certificateIssued: {
      type: Boolean,
      default: false,
    },
    registeredAt: {
      type: Date,
      default: Date.now,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    attendedAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate active registrations for the same student & event,
// while allowing a student who cancelled to re-register if permitted.
registrationSchema.index(
  { event: 1, student: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['registered', 'attended', 'completed'] },
    },
    name: 'unique_active_event_student_registration',
  }
);

registrationSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.__v;
    return ret;
  },
});

const Registration = mongoose.model('Registration', registrationSchema);
export default Registration;
