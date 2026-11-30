import mongoose from 'mongoose';
import { WEEKDAYS } from '../utils/dateUtils.js';

const availabilitySlotSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: WEEKDAYS,
      required: true,
    },
    startTime: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):([0-5]\d)$/,
    },
    endTime: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):([0-5]\d)$/,
    },
  },
  { _id: false }
);

const doctorProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
      index: true,
    },
    specialization: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    experienceYears: {
      type: Number,
      required: true,
      min: 0,
      max: 70,
      default: 1,
    },
    consultationFee: {
      type: Number,
      required: true,
      min: 0,
    },
    bio: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1000,
    },
    photoUrl: {
      type: String,
      default: '',
      trim: true,
    },
    slotDurationMins: {
      type: Number,
      default: 15,
      min: 5,
      max: 120,
    },
    weeklyAvailability: {
      type: [availabilitySlotSchema],
      default: [],
    },
    leaveDates: {
      type: [Date],
      default: [],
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

doctorProfileSchema.index({ specialization: 'text', bio: 'text' });

const DoctorProfile = mongoose.model('DoctorProfile', doctorProfileSchema);

export default DoctorProfile;
