import * as appointmentService from '../services/appointmentService.js';
import * as receptionService from '../services/receptionService.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const createAppointment = asyncHandler(async (req, res) => {
  const appointment = await appointmentService.bookAppointment(req.user._id, req.body);
  return sendSuccess(res, 201, 'Appointment booked. Please complete payment to confirm.', {
    appointment,
  });
});

export const getMyAppointments = asyncHandler(async (req, res) => {
  const result = await appointmentService.getMyAppointments(req.user._id, req.query);
  return sendSuccess(res, 200, 'Appointments fetched successfully', result);
});

export const rescheduleAppointment = asyncHandler(async (req, res) => {
  const appointment = await appointmentService.rescheduleAppointment(
    req.user._id,
    req.params.id,
    req.body
  );
  return sendSuccess(res, 200, 'Appointment rescheduled successfully', { appointment });
});

export const cancelAppointment = asyncHandler(async (req, res) => {
  const reason = req.body?.cancelReason || '';
  const appointment =
    req.user.role === 'receptionist'
      ? await receptionService.cancelByReceptionist(req.params.id, reason)
      : await appointmentService.cancelOwnAppointment(req.user._id, req.params.id, reason);

  return sendSuccess(res, 200, 'Appointment cancelled successfully', { appointment });
});

export const checkInAppointment = asyncHandler(async (req, res) => {
  const appointment = await receptionService.checkInAppointment(req.params.id);
  return sendSuccess(
    res,
    200,
    `Patient checked in with Token #${appointment.tokenNumber}`,
    { appointment }
  );
});
