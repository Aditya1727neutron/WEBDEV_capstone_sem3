import { Router } from 'express';
import * as appointmentController from '../controllers/appointmentController.js';
import * as doctorController from '../controllers/doctorController.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import { validate } from '../middleware/validate.js';
import {
  bookAppointmentSchema,
  cancelAppointmentSchema,
  rescheduleAppointmentSchema,
} from '../validators/appointmentValidator.js';
import { updateAppointmentStatusSchema } from '../validators/doctorValidator.js';

const router = Router();

router.post(
  '/',
  authenticate,
  authorize('patient'),
  validate(bookAppointmentSchema),
  appointmentController.createAppointment
);

router.get('/my', authenticate, authorize('patient'), appointmentController.getMyAppointments);

router.put(
  '/:id/reschedule',
  authenticate,
  authorize('patient'),
  validate(rescheduleAppointmentSchema),
  appointmentController.rescheduleAppointment
);

router.patch(
  '/:id/cancel',
  authenticate,
  authorize('patient', 'receptionist'),
  validate(cancelAppointmentSchema),
  appointmentController.cancelAppointment
);

router.patch(
  '/:id/check-in',
  authenticate,
  authorize('receptionist'),
  appointmentController.checkInAppointment
);

router.patch(
  '/:id/status',
  authenticate,
  authorize('doctor'),
  validate(updateAppointmentStatusSchema),
  doctorController.updateAppointmentStatus
);

export default router;
