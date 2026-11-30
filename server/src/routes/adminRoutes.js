import { Router } from 'express';
import * as adminController from '../controllers/adminController.js';
import { authenticate } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import { validate } from '../middleware/validate.js';
import {
  createDepartmentSchema,
  createDoctorSchema,
  createReceptionistSchema,
  updateDepartmentSchema,
  updateUserStatusSchema,
} from '../validators/adminValidator.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.post('/doctors', validate(createDoctorSchema), adminController.createDoctor);
router.post(
  '/receptionists',
  validate(createReceptionistSchema),
  adminController.createReceptionist
);
router.get('/users', adminController.getUsers);
router.patch(
  '/users/:id/status',
  validate(updateUserStatusSchema),
  adminController.updateUserStatus
);

router.post(
  '/departments',
  validate(createDepartmentSchema),
  adminController.createDepartment
);
router.put(
  '/departments/:id',
  validate(updateDepartmentSchema),
  adminController.updateDepartment
);
router.delete('/departments/:id', adminController.deleteDepartment);

router.get('/appointments', adminController.getAllAppointments);
router.get('/analytics', adminController.getAnalytics);

export default router;
