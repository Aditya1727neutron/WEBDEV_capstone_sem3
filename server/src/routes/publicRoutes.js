import { Router } from 'express';
import * as publicController from '../controllers/publicController.js';

const router = Router();

router.get('/departments', publicController.getDepartments);
router.get('/doctors', publicController.getDoctors);
router.get('/doctors/:id', publicController.getDoctorById);
router.get('/doctors/:id/slots', publicController.getDoctorSlots);

export default router;
