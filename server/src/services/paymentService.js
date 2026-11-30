import crypto from 'crypto';
import env from '../config/env.js';
import { getRazorpayClient, isRazorpayConfigured } from '../config/razorpay.js';
import Appointment from '../models/Appointment.js';
import Payment from '../models/Payment.js';
import ApiError from '../utils/ApiError.js';
import { sendAppointmentConfirmation } from './emailService.js';

const DEMO_FALLBACK_SECRET = 'clinicq_demo_razorpay_secret';

export async function createRazorpayOrder(patientUserId, appointmentId) {
  const appointment = await Appointment.findOne({
    _id: appointmentId,
    patient: patientUserId,
  }).populate({
    path: 'doctor',
    populate: [
      { path: 'user', select: 'name' },
      { path: 'department', select: 'name' },
    ],
  });

  if (!appointment) {
    throw new ApiError(404, 'Appointment not found.');
  }

  if (appointment.status === 'CANCELLED') {
    throw new ApiError(400, 'Cannot pay for a cancelled appointment.');
  }

  let payment = await Payment.findOne({ appointment: appointment._id });
  if (!payment) {
    payment = await Payment.create({
      appointment: appointment._id,
      amount: appointment.doctor.consultationFee,
      method: 'RAZORPAY',
      status: 'PENDING',
    });
    appointment.payment = payment._id;
    await appointment.save();
  }

  if (payment.status === 'PAID') {
    throw new ApiError(400, 'This appointment is already paid.');
  }

  const amountPaise = Math.round(payment.amount * 100);
  const razorpay = getRazorpayClient();

  if (razorpay) {
    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: `appt_${appointment._id.toString().slice(-12)}`,
      notes: {
        appointmentId: appointment._id.toString(),
        patientId: patientUserId.toString(),
      },
    });

    payment.method = 'RAZORPAY';
    payment.razorpayOrderId = order.id;
    await payment.save();

    return {
      orderId: order.id,
      amount: payment.amount,
      amountPaise: order.amount,
      currency: order.currency,
      keyId: env.razorpayKeyId,
      isDemo: false,
      appointmentId: appointment._id,
    };
  }

  if (!env.allowDemoPayment) {
    throw new ApiError(503, 'Razorpay keys are not configured on the server.');
  }

  // Simulated Test Order when Razorpay test credentials are not set in local dev
  const demoOrderId = `order_demo_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  payment.method = 'RAZORPAY';
  payment.razorpayOrderId = demoOrderId;
  await payment.save();

  return {
    orderId: demoOrderId,
    amount: payment.amount,
    amountPaise,
    currency: 'INR',
    keyId: 'rzp_test_demo',
    isDemo: true,
    appointmentId: appointment._id,
  };
}

export async function verifyRazorpayPayment(
  patientUserId,
  { appointmentId, razorpay_order_id, razorpay_payment_id, razorpay_signature, demoMode = false }
) {
  const appointment = await Appointment.findOne({
    _id: appointmentId,
    patient: patientUserId,
  })
    .populate('patient', 'name email phone')
    .populate({
      path: 'doctor',
      populate: [
        { path: 'user', select: 'name' },
        { path: 'department', select: 'name' },
      ],
    });

  if (!appointment) {
    throw new ApiError(404, 'Appointment not found.');
  }

  if (appointment.status === 'CANCELLED') {
    throw new ApiError(400, 'Cannot verify payment for a cancelled appointment.');
  }

  const payment = await Payment.findOne({ appointment: appointment._id });
  if (!payment) {
    throw new ApiError(404, 'Payment record not found.');
  }

  if (payment.status === 'PAID') {
    return { payment, appointment };
  }

  if (!payment.razorpayOrderId || payment.razorpayOrderId !== razorpay_order_id) {
    throw new ApiError(400, 'Razorpay order ID mismatch.');
  }

  const usingRealKeys = isRazorpayConfigured();
  const canUseDemoBypass = !usingRealKeys && env.allowDemoPayment && demoMode === true;

  if (!canUseDemoBypass) {
    if (!razorpay_signature || !razorpay_payment_id) {
      throw new ApiError(400, 'Razorpay payment ID and signature are required.');
    }

    const secret = usingRealKeys ? env.razorpayKeySecret : DEMO_FALLBACK_SECRET;
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const sigBuf = Buffer.from(razorpay_signature, 'utf8');
    const expBuf = Buffer.from(expectedSignature, 'utf8');
    const isValid = sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);

    if (!isValid) {
      payment.status = 'FAILED';
      await payment.save();
      throw new ApiError(400, 'Invalid Razorpay payment signature.');
    }
  }

  payment.status = 'PAID';
  payment.razorpayPaymentId = razorpay_payment_id || `pay_demo_${Date.now()}`;
  payment.razorpaySignature = razorpay_signature || 'demo_verified';
  payment.paidAt = new Date();
  await payment.save();

  await sendAppointmentConfirmation({
    patient: appointment.patient,
    doctorName: appointment.doctor.user?.name || 'Doctor',
    departmentName: appointment.doctor.department?.name || '',
    date: appointment.date,
    slotStart: appointment.slotStart,
    slotEnd: appointment.slotEnd,
    type: appointment.type,
  });

  return { payment: payment.toJSON(), appointment };
}
