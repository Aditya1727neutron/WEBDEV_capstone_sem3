import { Router } from 'express';
import * as queueController from '../controllers/queueController.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';

const router = Router();

router.get('/my-position', authenticate, authorize('patient'), queueController.getMyPosition);
router.patch('/call-next', authenticate, authorize('doctor'), queueController.callNext);
router.get('/doctor/:doctorId', authenticate, queueController.getDoctorLiveQueue);

export default router;
