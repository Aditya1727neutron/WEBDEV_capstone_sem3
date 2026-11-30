import crypto from 'crypto';
import Appointment from '../models/Appointment.js';
import DoctorProfile from '../models/DoctorProfile.js';
import Payment from '../models/Payment.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import {
  formatDateOnlyUTC,
  getClinicNow,
  minutesToTime,
  parseDateOnlyUTC,
  timeToMinutes,
} from '../utils/dateUtils.js';
import { sendAppointmentCancellation, sendAppointmentConfirmation } from './emailService.js';
import { emitDoctorQueueUpdate, getDoctorQueueSnapshot, getNextTokenNumber } from './queueService.js';
import { getAvailableSlots } from './slotService.js';

export async function registerWalkIn({
  patientId,
  name,
  phone,
  email,
  doctorId,
  date,
  slotStart,
  reason = '',
  markPaidCash = false,
}) {
  const doctor = await DoctorProfile.findById(doctorId)
    .populate('user', 'name email isActive')
    .populate('department', 'name');

  if (!doctor || !doctor.user || !doctor.user.isActive) {
    throw new ApiError(404, 'Doctor not found or inactive.');
  }

  // Resolve or create walk-in patient
  let patient = null;
  if (patientId) {
    patient = await User.findOne({ _id: patientId, role: 'patient' });
    if (!patient) throw new ApiError(404, 'Patient not found.');
  } else {
    if (email) {
      patient = await User.findOne({ email: email.toLowerCase() });
    }
    if (!patient && phone) {
      patient = await User.findOne({ phone, role: 'patient' });
    }
    if (!patient) {
      if (!name || !phone) {
        throw new ApiError(400, 'Patient name and phone are required for a new walk-in patient.');
      }
      const generatedEmail =
        email?.toLowerCase() || `walkin_${Date.now()}_${crypto.randomBytes(2).toString('hex')}@clinicq.local`;
      const passwordHash = await User.hashPassword(crypto.randomBytes(8).toString('hex'));
      patient = await User.create({
        name,
        email: generatedEmail,
        phone,
        passwordHash,
        role: 'patient',
        isActive: true,
      });
    }
  }

  const dateStr = date || getClinicNow().dateStr;
  const dateUTC = parseDateOnlyUTC(dateStr);

  let chosenStart = slotStart;
  let chosenEnd = null;
  const duration = doctor.slotDurationMins || 15;

  if (!chosenStart) {
    const avail = await getAvailableSlots(doctor._id, dateStr);
    if (avail.slots.length > 0) {
      chosenStart = avail.slots[0].slotStart;
      chosenEnd = avail.slots[0].slotEnd;
    } else {
      // Fallback immediate walk-in time if scheduled windows are full
      const clinicNow = getClinicNow();
      let mins = clinicNow.minutesFromMidnight;
      // Avoid collision with existing active appointments on this date
      const existing = await Appointment.find({
        doctor: doctor._id,
        date: dateUTC,
        status: { $ne: 'CANCELLED' },
      }).select('slotStart');
      const taken = new Set(existing.map((a) => a.slotStart));
      while (taken.has(minutesToTime(mins)) && mins + duration < 23 * 60 + 59) {
        mins += 1;
      }
      chosenStart = minutesToTime(mins);
      chosenEnd = minutesToTime(Math.min(mins + duration, 23 * 60 + 59));
    }
  } else {
    const startMins = timeToMinutes(chosenStart);
    chosenEnd = minutesToTime(Math.min(startMins + duration, 23 * 60 + 59));
  }

  const tokenNumber = await getNextTokenNumber(doctor._id, dateUTC);

  const appointment = await Appointment.create({
    patient: patient._id,
    doctor: doctor._id,
    date: dateUTC,
    slotStart: chosenStart,
    slotEnd: chosenEnd,
    reason,
    status: 'CHECKED_IN',
    type: 'WALK_IN',
    tokenNumber,
    checkedInAt: new Date(),
  });

  try {
    const payment = await Payment.create({
      appointment: appointment._id,
      amount: doctor.consultationFee,
      method: 'CASH',
      status: markPaidCash ? 'PAID' : 'PENDING',
      paidAt: markPaidCash ? new Date() : null,
    });

    appointment.payment = payment._id;
    await appointment.save();

    await emitDoctorQueueUpdate(doctor._id, dateStr).catch(() => null);

    if (patient.email && !patient.email.endsWith('@clinicq.local')) {
      await sendAppointmentConfirmation({
        patient,
        doctorName: doctor.user.name,
        departmentName: doctor.department?.name || '',
        date: dateUTC,
        slotStart: chosenStart,
        slotEnd: chosenEnd,
        type: 'WALK_IN',
      });
    }

    return Appointment.findById(appointment._id)
      .populate('patient', 'name email phone')
      .populate({
        path: 'doctor',
        populate: [
          { path: 'user', select: 'name email phone' },
          { path: 'department', select: 'name' },
        ],
      })
      .populate('payment');
  } catch (err) {
    await Appointment.findByIdAndDelete(appointment._id);
    throw err;
  }
}

export async function getReceptionQueue({ date, doctorId }) {
  const dateStr = date || getClinicNow().dateStr;
  const dateUTC = parseDateOnlyUTC(dateStr);

  if (doctorId) {
    const snapshot = await getDoctorQueueSnapshot(doctorId, dateStr);
    return { date: dateStr, queues: [snapshot] };
  }

  const doctors = await DoctorProfile.find()
    .populate('user', 'name isActive')
    .populate('department', 'name');

  const activeDoctors = doctors.filter((d) => d.user && d.user.isActive);
  const queues = await Promise.all(
    activeDoctors.map((doc) => getDoctorQueueSnapshot(doc._id, formatDateOnlyUTC(dateUTC)))
  );

  return { date: dateStr, queues };
}

export async function checkInAppointment(appointmentId) {
  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) {
    throw new ApiError(404, 'Appointment not found.');
  }

  if (appointment.status === 'CHECKED_IN') {
    throw new ApiError(400, `Patient is already checked in with token #${appointment.tokenNumber}.`);
  }

  if (appointment.status !== 'BOOKED') {
    throw new ApiError(400, `Only BOOKED appointments can be checked in (current: ${appointment.status}).`);
  }

  const tokenNumber =
    appointment.tokenNumber || (await getNextTokenNumber(appointment.doctor, appointment.date));

  appointment.status = 'CHECKED_IN';
  appointment.tokenNumber = tokenNumber;
  appointment.checkedInAt = new Date();
  await appointment.save();

  const dateStr = formatDateOnlyUTC(appointment.date);
  await emitDoctorQueueUpdate(appointment.doctor, dateStr).catch(() => null);

  return Appointment.findById(appointment._id)
    .populate('patient', 'name email phone')
    .populate({
      path: 'doctor',
      populate: [
        { path: 'user', select: 'name email phone' },
        { path: 'department', select: 'name' },
      ],
    })
    .populate('payment');
}

export async function collectCashPayment(appointmentId) {
  const appointment = await Appointment.findById(appointmentId).populate('doctor');
  if (!appointment) {
    throw new ApiError(404, 'Appointment not found.');
  }

  if (appointment.status === 'CANCELLED') {
    throw new ApiError(400, 'Cannot mark cash payment for a cancelled appointment.');
  }

  let payment = await Payment.findOne({ appointment: appointment._id });
  if (!payment) {
    payment = await Payment.create({
      appointment: appointment._id,
      amount: appointment.doctor.consultationFee,
      method: 'CASH',
      status: 'PAID',
      paidAt: new Date(),
    });
    appointment.payment = payment._id;
    await appointment.save();
  } else {
    if (payment.status === 'PAID') {
      throw new ApiError(400, 'Payment is already marked as PAID.');
    }
    payment.method = 'CASH';
    payment.status = 'PAID';
    payment.paidAt = new Date();
    await payment.save();
  }

  const dateStr = formatDateOnlyUTC(appointment.date);
  await emitDoctorQueueUpdate(appointment.doctor._id, dateStr).catch(() => null);

  return { payment: payment.toJSON(), appointment };
}

export async function cancelByReceptionist(appointmentId, cancelReason = '') {
  const appointment = await Appointment.findById(appointmentId)
    .populate('patient', 'name email phone')
    .populate({
      path: 'doctor',
      populate: [{ path: 'user', select: 'name' }],
    });

  if (!appointment) {
    throw new ApiError(404, 'Appointment not found.');
  }

  if (['CANCELLED', 'COMPLETED', 'NO_SHOW'].includes(appointment.status)) {
    throw new ApiError(400, `Cannot cancel appointment with status ${appointment.status}.`);
  }

  appointment.status = 'CANCELLED';
  appointment.cancelledAt = new Date();
  appointment.cancelReason = cancelReason || 'Cancelled by clinic reception';
  await appointment.save();

  let refunded = false;
  if (appointment.payment) {
    const payment = await Payment.findById(appointment.payment);
    if (payment && payment.status === 'PAID') {
      payment.status = 'REFUNDED';
      payment.refundedAt = new Date();
      await payment.save();
      refunded = true;
    }
  }

  const dateStr = formatDateOnlyUTC(appointment.date);
  await emitDoctorQueueUpdate(appointment.doctor._id, dateStr).catch(() => null);

  if (appointment.patient?.email && !appointment.patient.email.endsWith('@clinicq.local')) {
    await sendAppointmentCancellation({
      patient: appointment.patient,
      doctorName: appointment.doctor.user?.name || 'Doctor',
      date: appointment.date,
      slotStart: appointment.slotStart,
      refunded,
    });
  }

  return Appointment.findById(appointment._id)
    .populate('patient', 'name email phone')
    .populate({
      path: 'doctor',
      populate: [
        { path: 'user', select: 'name email phone' },
        { path: 'department', select: 'name' },
      ],
    })
    .populate('payment');
}
