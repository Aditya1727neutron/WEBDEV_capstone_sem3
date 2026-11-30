import { Router } from 'express';
import * as reportController from '../controllers/reportController.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import { uploadReportMiddleware } from '../middleware/upload.js';

const router = Router();

router.post(
  '/',
  authenticate,
  authorize('patient'),
  uploadReportMiddleware.single('file'),
  reportController.uploadReport
);

router.get('/my', authenticate, authorize('patient'), reportController.getMyReports);

export default router;
