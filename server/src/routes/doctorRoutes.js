import { Router } from 'express';
import * as doctorController from '../controllers/doctorController.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import { validate } from '../middleware/validate.js';
import { leaveDateSchema, updateAvailabilitySchema } from '../validators/doctorValidator.js';

const router = Router();

router.use(authenticate, authorize('doctor'));

router.get('/profile', doctorController.getOwnDoctorProfile);
router.get('/appointments', doctorController.getAppointments);
router.put('/availability', validate(updateAvailabilitySchema), doctorController.updateAvailability);
router.post('/leave', validate(leaveDateSchema), doctorController.addOrRemoveLeave);
router.get('/patients/:id/history', doctorController.getPatientHistory);

export default router;
