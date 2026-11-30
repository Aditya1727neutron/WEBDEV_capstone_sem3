import { z } from 'zod';
import { WEEKDAYS } from '../utils/dateUtils.js';

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const availabilityBlockSchema = z
  .object({
    day: z.enum(WEEKDAYS),
    startTime: z.string().regex(timeRegex, 'startTime must be HH:MM (24-hour)'),
    endTime: z.string().regex(timeRegex, 'endTime must be HH:MM (24-hour)'),
  })
  .refine((val) => val.startTime < val.endTime, {
    message: 'startTime must be earlier than endTime',
  });

export const createDepartmentSchema = z.object({
  name: z.string().trim().min(2, 'Department name must be at least 2 characters').max(80),
  description: z.string().trim().max(500).optional().default(''),
});

export const updateDepartmentSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    description: z.string().trim().max(500).optional(),
  })
  .refine((val) => Object.keys(val).length > 0, {
    message: 'Provide at least one field to update',
  });

export const createDoctorSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(6).max(72),
  phone: z.string().trim().regex(/^[+]?[\d\s-]{8,15}$/, 'Invalid phone number'),
  department: z.string().trim().min(1, 'Department ID is required'),
  specialization: z.string().trim().min(2).max(120),
  experienceYears: z.coerce.number().int().min(0).max(70),
  consultationFee: z.coerce.number().min(0).max(100000),
  bio: z.string().trim().max(1000).optional().default(''),
  photoUrl: z.string().trim().optional().default(''),
  slotDurationMins: z.coerce.number().int().min(5).max(120).optional().default(15),
  weeklyAvailability: z.array(availabilityBlockSchema).optional().default([]),
});

export const createReceptionistSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(6).max(72),
  phone: z.string().trim().regex(/^[+]?[\d\s-]{8,15}$/, 'Invalid phone number'),
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});
