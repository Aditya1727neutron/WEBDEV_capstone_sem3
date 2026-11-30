import { z } from 'zod';

export const walkInSchema = z
  .object({
    patientId: z.string().trim().optional(),
    name: z.string().trim().min(2).max(100).optional(),
    phone: z.string().trim().regex(/^[+]?[\d\s-]{8,15}$/, 'Invalid phone number').optional(),
    email: z.string().trim().email().toLowerCase().optional().or(z.literal('')),
    doctorId: z.string().trim().min(1, 'doctorId is required'),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    slotStart: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/).optional(),
    reason: z.string().trim().max(500).optional().default(''),
    markPaidCash: z.boolean().optional().default(false),
  })
  .refine((val) => Boolean(val.patientId || (val.name && val.phone)), {
    message: 'Provide either patientId or walk-in patient name and phone',
  });

export const cashPaymentSchema = z.object({
  appointmentId: z.string().trim().min(1, 'appointmentId is required'),
});
