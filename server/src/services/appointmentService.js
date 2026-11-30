import Appointment from '../models/Appointment.js';
import Payment from '../models/Payment.js';
import ApiError from '../utils/ApiError.js';
import { formatDateOnlyUTC, getSlotTimestampMs } from '../utils/dateUtils.js';
import { sendAppointmentCancellation } from './emailService.js';
import { emitDoctorQueueUpdate } from './queueService.js';
import { validateDoctorSlotWindow } from './slotService.js';

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

export async function bookAppointment(patientUserId, { doctorId, date, slotStart, reason = '' }) {
  const { doctor, dateUTC, slotEnd } = await validateDoctorSlotWindow(doctorId, date, slotStart);

  // Check if patient already holds an active appointment at the same slot
  const existingPatientSlot = await Appointment.findOne({
    patient: patientUserId,
    date: dateUTC,
    slotStart,
    status: { $in: ['BOOKED', 'CHECKED_IN', 'IN_PROGRESS'] },
  });

  if (existingPatientSlot) {
    throw new ApiError(409, 'You already have an active appointment at this date and time slot.');
  }

  // Create Appointment first — partial unique index enforces slot exclusivity even under concurrent requests
  const appointment = await Appointment.create({
    patient: patientUserId,
    doctor: doctor._id,
    date: dateUTC,
    slotStart,
    slotEnd,
    reason,
    status: 'BOOKED',
    type: 'ONLINE',
  });

  try {
    const payment = await Payment.create({
      appointment: appointment._id,
      amount: doctor.consultationFee,
      method: 'RAZORPAY',
      status: 'PENDING',
    });

    appointment.payment = payment._id;
    await appointment.save();

    const populated = await Appointment.findById(appointment._id)
      .populate('patient', 'name email phone')
      .populate({
        path: 'doctor',
        populate: [
          { path: 'user', select: 'name email phone' },
          { path: 'department', select: 'name' },
        ],
      })
      .populate('payment');

    return populated;
  } catch (err) {
    await Appointment.findByIdAndDelete(appointment._id);
    throw err;
  }
}

export async function getMyAppointments(patientUserId, { status, page = 1, limit = 20 }) {
  const filter = { patient: patientUserId };
  if (status) filter.status = status;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [appointments, total] = await Promise.all([
    Appointment.find(filter)
      .populate({
        path: 'doctor',
        populate: [
          { path: 'user', select: 'name email phone' },
          { path: 'department', select: 'name' },
        ],
      })
      .populate('payment')
      .sort({ date: -1, slotStart: -1 })
      .skip(skip)
      .limit(limitNum),
    Appointment.countDocuments(filter),
  ]);

  return {
    appointments,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  };
}

export async function rescheduleAppointment(patientUserId, appointmentId, { date, slotStart }) {
  const appointment = await Appointment.findOne({
    _id: appointmentId,
    patient: patientUserId,
  });

  if (!appointment) {
    throw new ApiError(404, 'Appointment not found.');
  }

  if (appointment.status !== 'BOOKED') {
    throw new ApiError(400, `Only BOOKED appointments can be rescheduled (current: ${appointment.status}).`);
  }

  const currentDateStr = formatDateOnlyUTC(appointment.date);
  const currentSlotMs = getSlotTimestampMs(currentDateStr, appointment.slotStart);
  if (currentSlotMs - Date.now() <= TWO_HOURS_MS) {
    throw new ApiError(
      400,
      'Appointments can only be rescheduled at least 2 hours before the current slot.'
    );
  }

  const { dateUTC, slotEnd } = await validateDoctorSlotWindow(
    appointment.doctor,
    date,
    slotStart
  );

  // Ensure patient doesn't collide with another appointment of their own
  const patientConflict = await Appointment.findOne({
    _id: { $ne: appointment._id },
    patient: patientUserId,
    date: dateUTC,
    slotStart,
    status: { $in: ['BOOKED', 'CHECKED_IN', 'IN_PROGRESS'] },
  });
  if (patientConflict) {
    throw new ApiError(409, 'You already have another active appointment at the target slot.');
  }

  appointment.date = dateUTC;
  appointment.slotStart = slotStart;
  appointment.slotEnd = slotEnd;
  await appointment.save();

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

export async function cancelOwnAppointment(patientUserId, appointmentId, cancelReason = '') {
  const appointment = await Appointment.findOne({
    _id: appointmentId,
    patient: patientUserId,
  })
    .populate('patient', 'name email phone')
    .populate({
      path: 'doctor',
      populate: [{ path: 'user', select: 'name' }],
    });

  if (!appointment) {
    throw new ApiError(404, 'Appointment not found.');
  }

  if (['CANCELLED', 'COMPLETED', 'NO_SHOW', 'IN_PROGRESS'].includes(appointment.status)) {
    throw new ApiError(400, `Cannot cancel an appointment with status ${appointment.status}.`);
  }

  const dateStr = formatDateOnlyUTC(appointment.date);
  const slotMs = getSlotTimestampMs(dateStr, appointment.slotStart);
  if (slotMs - Date.now() <= TWO_HOURS_MS) {
    throw new ApiError(
      400,
      'Appointments can only be cancelled more than 2 hours before the scheduled slot.'
    );
  }

  appointment.status = 'CANCELLED';
  appointment.cancelledAt = new Date();
  appointment.cancelReason = cancelReason || 'Cancelled by patient';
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

  await emitDoctorQueueUpdate(appointment.doctor._id, dateStr).catch(() => null);

  await sendAppointmentCancellation({
    patient: appointment.patient,
    doctorName: appointment.doctor.user?.name || 'Doctor',
    date: appointment.date,
    slotStart: appointment.slotStart,
    refunded,
  });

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
