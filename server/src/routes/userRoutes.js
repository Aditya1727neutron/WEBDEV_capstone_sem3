import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateProfileSchema } from '../validators/authValidator.js';

const router = Router();

router.put('/profile', authenticate, validate(updateProfileSchema), authController.updateProfile);

export default router;
