import Appointment from '../models/Appointment.js';
import DoctorProfile from '../models/DoctorProfile.js';
import Prescription from '../models/Prescription.js';
import ApiError from '../utils/ApiError.js';
import { formatDateOnlyUTC, parseDateOnlyUTC } from '../utils/dateUtils.js';
import { emitDoctorQueueUpdate } from './queueService.js';

export async function createPrescription(
  doctorUserId,
  { appointmentId, diagnosis, medicines, advice = '', followUpDate = null, markCompleted = true }
) {
  const doctorProfile = await DoctorProfile.findOne({ user: doctorUserId });
  if (!doctorProfile) {
    throw new ApiError(404, 'Doctor profile not found.');
  }

  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) {
    throw new ApiError(404, 'Appointment not found.');
  }

  // Strictly enforce that doctor can write prescriptions ONLY for their own appointments
  if (appointment.doctor.toString() !== doctorProfile._id.toString()) {
    throw new ApiError(403, 'You can only write prescriptions for your own appointments.');
  }

  if (['CANCELLED', 'NO_SHOW'].includes(appointment.status)) {
    throw new ApiError(400, `Cannot issue prescription for a ${appointment.status} appointment.`);
  }

  const existing = await Prescription.findOne({ appointment: appointment._id });
  if (existing) {
    throw new ApiError(409, 'A prescription has already been issued for this appointment.');
  }

  const prescription = await Prescription.create({
    appointment: appointment._id,
    doctor: doctorProfile._id,
    patient: appointment.patient,
    diagnosis,
    medicines,
    advice,
    followUpDate: followUpDate ? parseDateOnlyUTC(followUpDate) : null,
  });

  if (markCompleted && ['BOOKED', 'CHECKED_IN', 'IN_PROGRESS'].includes(appointment.status)) {
    appointment.status = 'COMPLETED';
    appointment.completedAt = new Date();
    await appointment.save();
    await emitDoctorQueueUpdate(doctorProfile._id, formatDateOnlyUTC(appointment.date)).catch(
      () => null
    );
  }

  return Prescription.findById(prescription._id)
    .populate('patient', 'name email phone')
    .populate({
      path: 'doctor',
      populate: [
        { path: 'user', select: 'name email phone' },
        { path: 'department', select: 'name' },
      ],
    })
    .populate('appointment', 'date slotStart slotEnd status tokenNumber');
}

export async function getMyPrescriptions(patientUserId, { page = 1, limit = 20 }) {
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [prescriptions, total] = await Promise.all([
    Prescription.find({ patient: patientUserId })
      .populate({
        path: 'doctor',
        populate: [
          { path: 'user', select: 'name email phone' },
          { path: 'department', select: 'name' },
        ],
      })
      .populate('appointment', 'date slotStart slotEnd status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Prescription.countDocuments({ patient: patientUserId }),
  ]);

  return {
    prescriptions,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  };
}

export async function getAuthorizedPrescription(prescriptionId, requesterUser) {
  const prescription = await Prescription.findById(prescriptionId)
    .populate('patient', 'name email phone')
    .populate({
      path: 'doctor',
      populate: [
        { path: 'user', select: 'name email phone' },
        { path: 'department', select: 'name' },
      ],
    })
    .populate('appointment', 'date slotStart slotEnd status tokenNumber');

  if (!prescription) {
    throw new ApiError(404, 'Prescription not found.');
  }

  const isPatientOwner =
    requesterUser.role === 'patient' &&
    prescription.patient?._id.toString() === requesterUser._id.toString();

  const isDoctorOwner =
    requesterUser.role === 'doctor' &&
    prescription.doctor?.user?._id.toString() === requesterUser._id.toString();

  const isAdmin = requesterUser.role === 'admin';

  if (!isPatientOwner && !isDoctorOwner && !isAdmin) {
    throw new ApiError(403, 'You do not have permission to access this prescription.');
  }

  return prescription;
}
