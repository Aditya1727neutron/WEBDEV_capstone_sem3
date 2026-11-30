import { z } from 'zod';

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const bookAppointmentSchema = z.object({
  doctorId: z.string().trim().min(1, 'doctorId is required'),
  date: z.string().regex(dateRegex, 'Date must be YYYY-MM-DD'),
  slotStart: z.string().regex(timeRegex, 'slotStart must be HH:MM (24-hour)'),
  reason: z.string().trim().max(500).optional().default(''),
});

export const rescheduleAppointmentSchema = z.object({
  date: z.string().regex(dateRegex, 'Date must be YYYY-MM-DD'),
  slotStart: z.string().regex(timeRegex, 'slotStart must be HH:MM (24-hour)'),
});

export const cancelAppointmentSchema = z
  .object({
    cancelReason: z.string().trim().max(300).optional().default(''),
  })
  .optional()
  .default({});

export const createOrderSchema = z.object({
  appointmentId: z.string().trim().min(1, 'appointmentId is required'),
});

export const verifyPaymentSchema = z.object({
  appointmentId: z.string().trim().min(1, 'appointmentId is required'),
  razorpay_order_id: z.string().trim().min(1, 'razorpay_order_id is required'),
  razorpay_payment_id: z.string().trim().optional().default(''),
  razorpay_signature: z.string().trim().optional().default(''),
  demoMode: z.boolean().optional().default(false),
});
