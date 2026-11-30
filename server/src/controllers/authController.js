import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import * as authService from '../services/authService.js';
import DoctorProfile from '../models/DoctorProfile.js';

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerPatient(req.body);
  return sendSuccess(res, 201, 'Patient registered successfully', result);
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body);
  return sendSuccess(res, 200, 'Login successful', result);
});

export const getMe = asyncHandler(async (req, res) => {
  const payload = { user: req.user.toJSON() };
  if (req.user.role === 'doctor') {
    const doctorProfile = await DoctorProfile.findOne({ user: req.user._id }).populate(
      'department',
      'name description'
    );
    payload.doctorProfile = doctorProfile;
  }
  return sendSuccess(res, 200, 'Authenticated user fetched', payload);
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await authService.updateOwnProfile(req.user._id, req.body);
  return sendSuccess(res, 200, 'Profile updated successfully', { user });
});
