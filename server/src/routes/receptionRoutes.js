import { Router } from 'express';
import * as receptionController from '../controllers/receptionController.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import { validate } from '../middleware/validate.js';
import { walkInSchema } from '../validators/receptionValidator.js';

const router = Router();

router.use(authenticate, authorize('receptionist'));

router.post('/walk-in', validate(walkInSchema), receptionController.registerWalkIn);
router.get('/queue', receptionController.getQueue);

export default router;
