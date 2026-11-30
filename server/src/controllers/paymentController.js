import * as paymentService from '../services/paymentService.js';
import * as receptionService from '../services/receptionService.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const createOrder = asyncHandler(async (req, res) => {
  const orderData = await paymentService.createRazorpayOrder(req.user._id, req.body.appointmentId);
  return sendSuccess(res, 200, 'Payment order created successfully', orderData);
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const result = await paymentService.verifyRazorpayPayment(req.user._id, req.body);
  return sendSuccess(res, 200, 'Payment verified and appointment confirmed', result);
});

export const collectCash = asyncHandler(async (req, res) => {
  const result = await receptionService.collectCashPayment(req.body.appointmentId);
  return sendSuccess(res, 200, 'Cash payment recorded successfully', result);
});
