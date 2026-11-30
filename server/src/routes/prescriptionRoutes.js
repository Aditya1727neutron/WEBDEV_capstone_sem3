import { Router } from 'express';
import * as prescriptionController from '../controllers/prescriptionController.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import { validate } from '../middleware/validate.js';
import { createPrescriptionSchema } from '../validators/prescriptionValidator.js';

const router = Router();

router.post(
  '/',
  authenticate,
  authorize('doctor'),
  validate(createPrescriptionSchema),
  prescriptionController.createPrescription
);

router.get('/my', authenticate, authorize('patient'), prescriptionController.getMyPrescriptions);

router.get(
  '/:id/pdf',
  authenticate,
  authorize('patient', 'doctor', 'admin'),
  prescriptionController.downloadPrescriptionPdf
);

router.get(
  '/:id',
  authenticate,
  authorize('patient', 'doctor', 'admin'),
  prescriptionController.getPrescriptionById
);

export default router;
