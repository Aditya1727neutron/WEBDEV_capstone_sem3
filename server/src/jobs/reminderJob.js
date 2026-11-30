import cron from 'node-cron';
import Appointment from '../models/Appointment.js';
import Payment from '../models/Payment.js';
import { addDaysToDateStr, formatDateOnlyUTC, getClinicNow, parseDateOnlyUTC } from '../utils/dateUtils.js';
import { sendAppointmentReminder } from '../services/emailService.js';
import { emitDoctorQueueUpdate } from '../services/queueService.js';

const TEN_MINUTES_MS = 10 * 60 * 1000;

/**
 * Cancels online bookings whose Razorpay payment remained PENDING for more than 10 minutes.
 */
export async function expireUnpaidOnlineAppointments(nowMs = Date.now()) {
  const cutoff = new Date(nowMs - TEN_MINUTES_MS);

  const staleAppointments = await Appointment.find({
    type: 'ONLINE',
    status: 'BOOKED',
    createdAt: { $lte: cutoff },
  }).populate('payment');

  let expiredCount = 0;

  for (const appt of staleAppointments) {
    if (!appt.payment || appt.payment.status !== 'PENDING') {
      continue;
    }

    appt.status = 'CANCELLED';
    appt.cancelledAt = new Date(nowMs);
    appt.cancelReason = 'Auto-cancelled: online payment not completed within 10 minutes';
    await appt.save();

    await Payment.findByIdAndUpdate(appt.payment._id, { status: 'FAILED' });
    await emitDoctorQueueUpdate(appt.doctor, formatDateOnlyUTC(appt.date)).catch(() => null);
    expiredCount += 1;
  }

  return expiredCount;
}

/**
 * Sends reminder emails for tomorrow's active appointments.
 */
export async function sendNextDayAppointmentReminders() {
  const todayStr = getClinicNow().dateStr;
  const tomorrowStr = addDaysToDateStr(todayStr, 1);
  const tomorrowUTC = parseDateOnlyUTC(tomorrowStr);

  const appointments = await Appointment.find({
    date: tomorrowUTC,
    status: { $in: ['BOOKED', 'CHECKED_IN'] },
  })
    .populate('patient', 'name email')
    .populate({
      path: 'doctor',
      populate: [
        { path: 'user', select: 'name' },
        { path: 'department', select: 'name' },
      ],
    });

  let sentCount = 0;
  for (const appt of appointments) {
    if (!appt.patient?.email || appt.patient.email.endsWith('@clinicq.local')) {
      continue;
    }
    await sendAppointmentReminder({
      patient: appt.patient,
      doctorName: appt.doctor?.user?.name || 'Doctor',
      departmentName: appt.doctor?.department?.name || '',
      date: appt.date,
      slotStart: appt.slotStart,
    });
    sentCount += 1;
  }

  return sentCount;
}

let scheduledTasks = [];

export function startCronJobs() {
  if (scheduledTasks.length > 0) return scheduledTasks;

  // Every minute: expire unpaid online bookings older than 10 minutes
  const expiryTask = cron.schedule('* * * * *', async () => {
    try {
      const count = await expireUnpaidOnlineAppointments();
      if (count > 0) {
        console.log(`[Cron] Auto-expired ${count} unpaid online appointment(s).`);
      }
    } catch (err) {
      console.error('[Cron] Unpaid expiry job failed:', err.message);
    }
  });

  // Daily at 08:00 AM server time: send next-day reminders
  const reminderTask = cron.schedule('0 8 * * *', async () => {
    try {
      const count = await sendNextDayAppointmentReminders();
      console.log(`[Cron] Sent ${count} next-day appointment reminder(s).`);
    } catch (err) {
      console.error('[Cron] Daily reminder job failed:', err.message);
    }
  });

  scheduledTasks = [expiryTask, reminderTask];
  return scheduledTasks;
}

export function stopCronJobs() {
  for (const task of scheduledTasks) {
    task.stop();
  }
  scheduledTasks = [];
}
