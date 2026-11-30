import Appointment from '../models/Appointment.js';
import DoctorProfile from '../models/DoctorProfile.js';
import Prescription from '../models/Prescription.js';
import Report from '../models/Report.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { formatDateOnlyUTC, getClinicNow, parseDateOnlyUTC } from '../utils/dateUtils.js';

export async function getDoctorProfileByUserId(userId) {
  const profile = await DoctorProfile.findOne({ user: userId })
    .populate('user', 'name email phone isActive')
    .populate('department', 'name description');

  if (!profile) {
    throw new ApiError(404, 'Doctor profile not found.');
  }
  return profile;
}

export async function listPublicDoctors({ department, search, maxFee, page = 1, limit = 12 }) {
  const activeDoctorUsers = await User.find({ role: 'doctor', isActive: true }).select('_id name');
  const activeUserIds = activeDoctorUsers.map((u) => u._id);

  const filter = { user: { $in: activeUserIds } };
  if (department) {
    filter.department = department;
  }
  if (maxFee !== undefined && maxFee !== '') {
    filter.consultationFee = { $lte: Number(maxFee) };
  }
  if (search) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const matchingUserIds = activeDoctorUsers
      .filter((u) => regex.test(u.name))
      .map((u) => u._id);
    filter.$or = [
      { specialization: regex },
      { bio: regex },
      ...(matchingUserIds.length > 0 ? [{ user: { $in: matchingUserIds } }] : []),
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [doctors, total] = await Promise.all([
    DoctorProfile.find(filter)
      .populate('user', 'name email phone isActive')
      .populate('department', 'name description')
      .sort({ experienceYears: -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    DoctorProfile.countDocuments(filter),
  ]);

  return {
    doctors,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  };
}

export async function getPublicDoctorById(doctorProfileId) {
  const doctor = await DoctorProfile.findById(doctorProfileId)
    .populate('user', 'name email phone isActive')
    .populate('department', 'name description');

  if (!doctor || !doctor.user || !doctor.user.isActive) {
    throw new ApiError(404, 'Doctor not found.');
  }
  return doctor;
}

export async function updateAvailability(userId, { slotDurationMins, weeklyAvailability }) {
  const profile = await getDoctorProfileByUserId(userId);

  // Check for overlapping blocks on the same day
  const byDay = {};
  for (const block of weeklyAvailability) {
    if (!byDay[block.day]) byDay[block.day] = [];
    for (const existing of byDay[block.day]) {
      if (block.startTime < existing.endTime && block.endTime > existing.startTime) {
        throw new ApiError(
          400,
          `Overlapping availability window on ${block.day}: ${block.startTime}-${block.endTime}`
        );
      }
    }
    byDay[block.day].push(block);
  }

  if (slotDurationMins !== undefined) {
    profile.slotDurationMins = slotDurationMins;
  }
  profile.weeklyAvailability = weeklyAvailability;
  await profile.save();
  return profile;
}

export async function manageLeaveDate(userId, dateStr, action = 'add') {
  const profile = await getDoctorProfileByUserId(userId);
  const targetUTC = parseDateOnlyUTC(dateStr);

  if (action === 'remove') {
    profile.leaveDates = profile.leaveDates.filter((d) => formatDateOnlyUTC(d) !== dateStr);
  } else {
    const alreadyExists = profile.leaveDates.some((d) => formatDateOnlyUTC(d) === dateStr);
    if (!alreadyExists) {
      profile.leaveDates.push(targetUTC);
      profile.leaveDates.sort((a, b) => a.getTime() - b.getTime());
    }
  }

  await profile.save();
  return profile;
}

export async function getDoctorAppointments(userId, { date, status, page = 1, limit = 50 }) {
  const profile = await getDoctorProfileByUserId(userId);
  const filter = { doctor: profile._id };

  if (date) {
    filter.date = parseDateOnlyUTC(date);
  } else if (!status) {
    // Default to today's clinic date if neither date nor status filter supplied
    const { dateStr } = getClinicNow();
    filter.date = parseDateOnlyUTC(dateStr);
  }

  if (status) {
    filter.status = status;
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 50));
  const skip = (pageNum - 1) * limitNum;

  const [appointments, total] = await Promise.all([
    Appointment.find(filter)
      .populate('patient', 'name email phone')
      .populate('payment')
      .sort({ date: 1, tokenNumber: 1, slotStart: 1 })
      .skip(skip)
      .limit(limitNum),
    Appointment.countDocuments(filter),
  ]);

  return {
    doctorProfile: profile,
    appointments,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  };
}

const ALLOWED_DOCTOR_TRANSITIONS = {
  BOOKED: ['IN_PROGRESS', 'COMPLETED', 'NO_SHOW', 'CANCELLED'],
  CHECKED_IN: ['IN_PROGRESS', 'COMPLETED', 'NO_SHOW', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

export async function updateAppointmentStatusByDoctor(userId, appointmentId, status, cancelReason = '') {
  const profile = await getDoctorProfileByUserId(userId);
  const appointment = await Appointment.findOne({
    _id: appointmentId,
    doctor: profile._id,
  })
    .populate('patient', 'name email phone')
    .populate('payment');

  if (!appointment) {
    throw new ApiError(404, 'Appointment not found for this doctor.');
  }

  const allowed = ALLOWED_DOCTOR_TRANSITIONS[appointment.status] || [];
  if (!allowed.includes(status)) {
    throw new ApiError(400, `Cannot change appointment status from ${appointment.status} to ${status}.`);
  }

  appointment.status = status;
  if (status === 'COMPLETED') appointment.completedAt = new Date();
  if (status === 'CANCELLED') {
    appointment.cancelledAt = new Date();
    appointment.cancelReason = cancelReason || 'Cancelled by doctor';
  }

  await appointment.save();
  return appointment;
}

export async function getPatientHistoryForDoctor(doctorUserId, patientId) {
  const profile = await getDoctorProfileByUserId(doctorUserId);

  // Enforce doctor-patient access scoping in query
  const hasRelationship = await Appointment.exists({
    doctor: profile._id,
    patient: patientId,
  });

  if (!hasRelationship) {
    throw new ApiError(403, 'You can only view medical history for your own patients.');
  }

  const [patient, appointments, prescriptions, reports] = await Promise.all([
    User.findById(patientId).select('name email phone createdAt'),
    Appointment.find({ doctor: profile._id, patient: patientId })
      .populate('payment')
      .sort({ date: -1, slotStart: -1 }),
    Prescription.find({ doctor: profile._id, patient: patientId })
      .populate('appointment', 'date slotStart status')
      .sort({ createdAt: -1 }),
    Report.find({ patient: patientId }).sort({ createdAt: -1 }),
  ]);

  if (!patient) {
    throw new ApiError(404, 'Patient not found.');
  }

  return { patient, appointments, prescriptions, reports };
}
