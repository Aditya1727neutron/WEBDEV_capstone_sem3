import Department from '../models/Department.js';
import * as doctorService from '../services/doctorService.js';
import * as slotService from '../services/slotService.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getDepartments = asyncHandler(async (_req, res) => {
  const departments = await Department.find().sort({ name: 1 });
  return sendSuccess(res, 200, 'Departments fetched successfully', { departments });
});

export const getDoctors = asyncHandler(async (req, res) => {
  const { department, search, maxFee, page, limit } = req.query;
  const result = await doctorService.listPublicDoctors({
    department,
    search,
    maxFee,
    page,
    limit,
  });
  return sendSuccess(res, 200, 'Doctors fetched successfully', result);
});

export const getDoctorById = asyncHandler(async (req, res) => {
  const doctor = await doctorService.getPublicDoctorById(req.params.id);
  return sendSuccess(res, 200, 'Doctor details fetched successfully', { doctor });
});

export const getDoctorSlots = asyncHandler(async (req, res) => {
  const { date } = req.query;
  const result = await slotService.getAvailableSlots(req.params.id, date);
  return sendSuccess(res, 200, 'Available slots fetched successfully', result);
});
