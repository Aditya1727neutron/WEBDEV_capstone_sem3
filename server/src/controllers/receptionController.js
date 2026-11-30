import * as receptionService from '../services/receptionService.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const registerWalkIn = asyncHandler(async (req, res) => {
  const appointment = await receptionService.registerWalkIn(req.body);
  return sendSuccess(
    res,
    201,
    `Walk-in registered with Token #${appointment.tokenNumber}`,
    { appointment }
  );
});

export const getQueue = asyncHandler(async (req, res) => {
  const data = await receptionService.getReceptionQueue(req.query);
  return sendSuccess(res, 200, 'Reception queue fetched successfully', data);
});
