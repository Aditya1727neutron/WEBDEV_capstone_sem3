import nodemailer from 'nodemailer';
import env from './env.js';

let transporter = null;

export function isSmtpConfigured() {
  return Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);
}

export function getMailTransporter() {
  if (transporter) return transporter;

  if (isSmtpConfigured()) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  } else {
    // Dev/test JSON transport so mail flow can be verified without external SMTP credentials
    transporter = nodemailer.createTransport({ jsonTransport: true });
  }

  return transporter;
}
