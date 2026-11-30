import env from '../config/env.js';
import { getMailTransporter, isSmtpConfigured } from '../config/mailer.js';
import { formatDateOnlyUTC } from '../utils/dateUtils.js';

async function sendMailSafe({ to, subject, html, text }) {
  try {
    const transporter = getMailTransporter();
    const info = await transporter.sendMail({
      from: env.smtp.from,
      to,
      subject,
      text,
      html,
    });

    if (!isSmtpConfigured() && env.nodeEnv === 'development') {
      console.log(`[Email Simulated] To: ${to} | Subject: ${subject}`);
    }
    return info;
  } catch (err) {
    // Never fail a core booking/cancellation API request if SMTP fails
    if (env.nodeEnv !== 'test') {
      console.error('[EmailService] Failed to send email:', err.message);
    }
    return null;
  }
}

export async function sendAppointmentConfirmation({ patient, doctorName, departmentName, date, slotStart, slotEnd, type }) {
  const dateStr = formatDateOnlyUTC(date);
  const subject = `ClinicQ Booking Confirmed: ${dateStr} at ${slotStart}`;
  const text = `Hi ${patient.name}, your ${type === 'WALK_IN' ? 'walk-in' : 'online'} appointment with Dr. ${doctorName} (${departmentName}) on ${dateStr} (${slotStart} - ${slotEnd}) is confirmed.`;
  const html = `
    <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 560px; margin: 0 auto;">
      <h2 style="color: #0f766e;">${env.clinicName} — Appointment Confirmed</h2>
      <p>Hi <strong>${patient.name}</strong>,</p>
      <p>Your appointment has been confirmed with the following details:</p>
      <ul>
        <li><strong>Doctor:</strong> Dr. ${doctorName} (${departmentName})</li>
        <li><strong>Date:</strong> ${dateStr}</li>
        <li><strong>Time Slot:</strong> ${slotStart} – ${slotEnd}</li>
        <li><strong>Type:</strong> ${type}</li>
      </ul>
      <p>Please arrive 10 minutes early and check in at the reception desk to receive your live queue token.</p>
    </div>
  `;
  return sendMailSafe({ to: patient.email, subject, text, html });
}

export async function sendAppointmentCancellation({ patient, doctorName, date, slotStart, refunded }) {
  const dateStr = formatDateOnlyUTC(date);
  const subject = `ClinicQ Appointment Cancelled: ${dateStr} at ${slotStart}`;
  const refundNote = refunded ? ' Your online payment has been marked for refund.' : '';
  const text = `Hi ${patient.name}, your appointment with Dr. ${doctorName} on ${dateStr} at ${slotStart} has been cancelled.${refundNote}`;
  const html = `
    <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 560px; margin: 0 auto;">
      <h2 style="color: #be123c;">${env.clinicName} — Appointment Cancelled</h2>
      <p>Hi <strong>${patient.name}</strong>,</p>
      <p>Your appointment with <strong>Dr. ${doctorName}</strong> scheduled on <strong>${dateStr} at ${slotStart}</strong> has been cancelled.</p>
      ${refunded ? '<p><strong>Refund Status:</strong> Marked for refund (will reflect in 5–7 business days).</p>' : ''}
    </div>
  `;
  return sendMailSafe({ to: patient.email, subject, text, html });
}

export async function sendAppointmentReminder({ patient, doctorName, departmentName, date, slotStart }) {
  const dateStr = formatDateOnlyUTC(date);
  const subject = `ClinicQ Reminder: Tomorrow's appointment at ${slotStart}`;
  const text = `Reminder: Hi ${patient.name}, you have an appointment tomorrow (${dateStr}) at ${slotStart} with Dr. ${doctorName} (${departmentName}).`;
  const html = `
    <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 560px; margin: 0 auto;">
      <h2 style="color: #0f766e;">${env.clinicName} — Appointment Reminder</h2>
      <p>Hi <strong>${patient.name}</strong>,</p>
      <p>This is a friendly reminder for your upcoming appointment tomorrow:</p>
      <ul>
        <li><strong>Doctor:</strong> Dr. ${doctorName} (${departmentName})</li>
        <li><strong>Date:</strong> ${dateStr}</li>
        <li><strong>Time:</strong> ${slotStart}</li>
      </ul>
      <p>You can track your live queue position on ClinicQ after check-in.</p>
    </div>
  `;
  return sendMailSafe({ to: patient.email, subject, text, html });
}
