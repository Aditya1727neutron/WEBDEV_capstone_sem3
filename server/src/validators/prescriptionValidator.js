import { z } from 'zod';

export const createPrescriptionSchema = z.object({
  appointmentId: z.string().trim().min(1, 'appointmentId is required'),
  diagnosis: z.string().trim().min(2, 'Diagnosis is required').max(1000),
  medicines: z
    .array(
      z.object({
        name: z.string().trim().min(1, 'Medicine name is required'),
        dosage: z.string().trim().min(1, 'Dosage is required'),
        frequency: z.string().trim().min(1, 'Frequency is required'),
        duration: z.string().trim().min(1, 'Duration is required'),
        notes: z.string().trim().optional().default(''),
      })
    )
    .min(1, 'At least one medicine must be added'),
  advice: z.string().trim().max(1500).optional().default(''),
  followUpDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'followUpDate must be YYYY-MM-DD')
    .nullable()
    .optional(),
  markCompleted: z.boolean().optional().default(true),
});
