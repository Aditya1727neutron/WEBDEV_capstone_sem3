import { z } from 'zod';
import { availabilityBlockSchema } from './adminValidator.js';

export const updateAvailabilitySchema = z.object({
  slotDurationMins: z.coerce.number().int().min(5).max(120).optional(),
  weeklyAvailability: z.array(availabilityBlockSchema),
});

export const leaveDateSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  action: z.enum(['add', 'remove']).optional().default('add'),
});

export const updateAppointmentStatusSchema = z.object({
  status: z.enum(['IN_PROGRESS', 'COMPLETED', 'NO_SHOW', 'CANCELLED']),
  cancelReason: z.string().trim().max(300).optional(),
});
