import * as doctorService from '../services/doctorService.js';
import { emitDoctorQueueUpdate } from '../services/queueService.js';
import { sendSuccess } from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { formatDateOnlyUTC } from '../utils/dateUtils.js';

export const getOwnDoctorProfile = asyncHandler(async (req, res) => {
  const profile = await doctorService.getDoctorProfileByUserId(req.user._id);
  return sendSuccess(res, 200, 'Doctor profile fetched successfully', { doctor: profile });
});

export const getAppointments = asyncHandler(async (req, res) => {
  const result = await doctorService.getDoctorAppointments(req.user._id, req.query);
  return sendSuccess(res, 200, 'Doctor appointments fetched successfully', result);
});

export const updateAvailability = asyncHandler(async (req, res) => {
  const doctor = await doctorService.updateAvailability(req.user._id, req.body);
  return sendSuccess(res, 200, 'Doctor availability updated successfully', { doctor });
});

export const addOrRemoveLeave = asyncHandler(async (req, res) => {
  const doctor = await doctorService.manageLeaveDate(req.user._id, req.body.date, req.body.action);
  return sendSuccess(res, 200, 'Doctor leave schedule updated successfully', { doctor });
});

export const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const appointment = await doctorService.updateAppointmentStatusByDoctor(
    req.user._id,
    req.params.id,
    req.body.status,
    req.body.cancelReason
  );
  await emitDoctorQueueUpdate(appointment.doctor, formatDateOnlyUTC(appointment.date)).catch(
    () => null
  );
  return sendSuccess(res, 200, 'Appointment status updated successfully', { appointment });
});

export const getPatientHistory = asyncHandler(async (req, res) => {
  const history = await doctorService.getPatientHistoryForDoctor(req.user._id, req.params.id);
  return sendSuccess(res, 200, 'Patient medical history fetched successfully', history);
});
