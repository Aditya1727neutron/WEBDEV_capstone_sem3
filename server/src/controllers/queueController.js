import DoctorProfile from '../models/DoctorProfile.js';
import * as queueService from '../services/queueService.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getMyPosition = asyncHandler(async (req, res) => {
  const positions = await queueService.getPatientQueuePosition(req.user._id);
  return sendSuccess(res, 200, 'Queue position fetched successfully', { positions });
});

export const callNext = asyncHandler(async (req, res) => {
  const completeCurrent = Boolean(req.body?.completeCurrent);
  const result = await queueService.callNextPatient(req.user._id, { completeCurrent });
  return sendSuccess(res, 200, 'Queue advanced to next patient', result);
});

export const getDoctorLiveQueue = asyncHandler(async (req, res) => {
  let doctorId = req.params.doctorId;
  if (doctorId === 'me') {
    const profile = await DoctorProfile.findOne({ user: req.user._id });
    if (!profile) throw new ApiError(404, 'Doctor profile not found.');
    doctorId = profile._id.toString();
  }
  const snapshot = await queueService.getDoctorQueueSnapshot(doctorId, req.query.date);
  return sendSuccess(res, 200, 'Live queue fetched successfully', snapshot);
});
