import dotenv from 'dotenv';

dotenv.config();

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  serverUrl: process.env.SERVER_URL || 'http://localhost:5000',
  clinicTimezoneOffset: process.env.CLINIC_TIMEZONE_OFFSET || '+05:30',
  clinicName: process.env.CLINIC_NAME || 'ClinicQ Health Center',
  clinicAddress: process.env.CLINIC_ADDRESS || '120 MG Road, Indiranagar, Bengaluru 560038',
  clinicPhone: process.env.CLINIC_PHONE || '+91 80 4123 9000',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/clinicq',
  jwtSecret: process.env.JWT_SECRET || 'clinicq_dev_jwt_secret_key_change_in_production_2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  allowDemoPayment: process.env.ALLOW_DEMO_PAYMENT !== 'false',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'ClinicQ <no-reply@clinicq.local>',
  },
  seedAdmin: {
    name: process.env.SEED_ADMIN_NAME || 'ClinicQ Admin',
    email: process.env.SEED_ADMIN_EMAIL || 'admin@clinicq.in',
    password: process.env.SEED_ADMIN_PASSWORD || 'Admin@123',
    phone: process.env.SEED_ADMIN_PHONE || '9876543210',
  },
};

export default env;
