import mongoose from 'mongoose';

export const APPOINTMENT_STATUSES = [
  'BOOKED',
  'CHECKED_IN',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
];

export const ACTIVE_NON_CANCELLED_STATUSES = [
  'BOOKED',
  'CHECKED_IN',
  'IN_PROGRESS',
  'COMPLETED',
  'NO_SHOW',
];

export const APPOINTMENT_TYPES = ['ONLINE', 'WALK_IN'];

const appointmentSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DoctorProfile',
      required: true,
      index: true,
    },
    date: {
      type: Date,
      required: true,
      index: true,
    },
    slotStart: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):([0-5]\d)$/,
    },
    slotEnd: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):([0-5]\d)$/,
    },
    reason: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    status: {
      type: String,
      enum: APPOINTMENT_STATUSES,
      default: 'BOOKED',
      index: true,
    },
    type: {
      type: String,
      enum: APPOINTMENT_TYPES,
      default: 'ONLINE',
    },
    tokenNumber: {
      type: Number,
      default: null,
    },
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
      default: null,
    },
    checkedInAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancelReason: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Prevent double-booking a doctor's slot across all non-CANCELLED appointments
// (MongoDB partialFilterExpression uses $in since $ne is not permitted in partial indexes)
appointmentSchema.index(
  { doctor: 1, date: 1, slotStart: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ACTIVE_NON_CANCELLED_STATUSES },
    },
  }
);

// Prevent a patient from holding two active appointments at the same date & slot
appointmentSchema.index(
  { patient: 1, date: 1, slotStart: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['BOOKED', 'CHECKED_IN', 'IN_PROGRESS'] },
    },
  }
);

appointmentSchema.index({ doctor: 1, date: 1, tokenNumber: 1 });
appointmentSchema.index({ patient: 1, date: -1 });

const Appointment = mongoose.model('Appointment', appointmentSchema);

export default Appointment;
