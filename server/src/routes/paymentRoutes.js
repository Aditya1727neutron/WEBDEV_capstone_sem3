import { Router } from 'express';
import * as paymentController from '../controllers/paymentController.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import { validate } from '../middleware/validate.js';
import { createOrderSchema, verifyPaymentSchema } from '../validators/appointmentValidator.js';
import { cashPaymentSchema } from '../validators/receptionValidator.js';

const router = Router();

router.post(
  '/create-order',
  authenticate,
  authorize('patient'),
  validate(createOrderSchema),
  paymentController.createOrder
);

router.post(
  '/verify',
  authenticate,
  authorize('patient'),
  validate(verifyPaymentSchema),
  paymentController.verifyPayment
);

router.post(
  '/cash',
  authenticate,
  authorize('receptionist'),
  validate(cashPaymentSchema),
  paymentController.collectCash
);

export default router;
