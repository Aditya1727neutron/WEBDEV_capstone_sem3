import * as reportService from '../services/reportService.js';
import ApiError from '../utils/ApiError.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const uploadReport = asyncHandler(async (req, res) => {
  const title = req.body?.title?.trim();
  if (!title) {
    throw new ApiError(400, 'Report title is required.');
  }

  const report = await reportService.uploadMedicalReport(req.user._id, {
    title,
    appointmentId: req.body?.appointmentId || null,
    file: req.file,
  });

  return sendSuccess(res, 201, 'Medical report uploaded successfully', { report });
});

export const getMyReports = asyncHandler(async (req, res) => {
  const result = await reportService.getMyReports(req.user._id, req.query);
  return sendSuccess(res, 200, 'Medical reports fetched successfully', result);
});
