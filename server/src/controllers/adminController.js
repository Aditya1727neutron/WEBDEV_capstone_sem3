import * as adminService from '../services/adminService.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const createDoctor = asyncHandler(async (req, res) => {
  const doctor = await adminService.createDoctor(req.body);
  return sendSuccess(res, 201, 'Doctor created successfully', { doctor });
});

export const createReceptionist = asyncHandler(async (req, res) => {
  const receptionist = await adminService.createReceptionist(req.body);
  return sendSuccess(res, 201, 'Receptionist created successfully', { user: receptionist });
});

export const getUsers = asyncHandler(async (req, res) => {
  const result = await adminService.listUsers(req.query);
  return sendSuccess(res, 200, 'Users fetched successfully', result);
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await adminService.updateUserStatus(req.user._id, req.params.id, req.body.isActive);
  return sendSuccess(res, 200, 'User status updated successfully', { user });
});

export const createDepartment = asyncHandler(async (req, res) => {
  const department = await adminService.createDepartment(req.body);
  return sendSuccess(res, 201, 'Department created successfully', { department });
});

export const updateDepartment = asyncHandler(async (req, res) => {
  const department = await adminService.updateDepartment(req.params.id, req.body);
  return sendSuccess(res, 200, 'Department updated successfully', { department });
});

export const deleteDepartment = asyncHandler(async (req, res) => {
  const department = await adminService.deleteDepartment(req.params.id);
  return sendSuccess(res, 200, 'Department deleted successfully', { department });
});

export const getAllAppointments = asyncHandler(async (req, res) => {
  const result = await adminService.listAllAppointments(req.query);
  return sendSuccess(res, 200, 'Appointments fetched successfully', result);
});

export const getAnalytics = asyncHandler(async (_req, res) => {
  const analytics = await adminService.getAnalytics();
  return sendSuccess(res, 200, 'Analytics fetched successfully', analytics);
});
