import mongoose from 'mongoose';
import request from 'supertest';
import app from '../app.js';
import Appointment from '../models/Appointment.js';
import Department from '../models/Department.js';
import DoctorProfile from '../models/DoctorProfile.js';
import Payment from '../models/Payment.js';
import Prescription from '../models/Prescription.js';
import Report from '../models/Report.js';
import User from '../models/User.js';
import { signToken } from '../services/authService.js';
import { addDaysToDateStr, getClinicNow, WEEKDAYS } from '../utils/dateUtils.js';

export async function connectTestDB(suiteName = 'default') {
  const uri = `mongodb://127.0.0.1:27017/clinicq_test_${suiteName}_${process.pid}`;
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  await Promise.all([
    User.init(),
    Department.init(),
    DoctorProfile.init(),
    Appointment.init(),
    Payment.init(),
    Prescription.init(),
    Report.init(),
  ]);
}

export async function clearTestDB() {
  await Promise.all([
    User.deleteMany({}),
    Department.deleteMany({}),
    DoctorProfile.deleteMany({}),
    Appointment.deleteMany({}),
    Payment.deleteMany({}),
    Prescription.deleteMany({}),
    Report.deleteMany({}),
  ]);
}

export async function disconnectTestDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
}

export async function createUserWithToken({
  name = 'Test User',
  email,
  password = 'Password@123',
  phone = '9876543210',
  role = 'patient',
  isActive = true,
}) {
  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    phone,
    role,
    isActive,
  });
  return { user, token: signToken(user) };
}

export async function createDoctorFixture({
  name = 'Test Doctor',
  email = `doc_${Date.now()}_${Math.random().toString(16).slice(2)}@clinicq.in`,
  deptName = `Dept_${Date.now()}_${Math.random().toString(16).slice(2)}`,
  consultationFee = 500,
  slotDurationMins = 15,
} = {}) {
  const department = await Department.create({
    name: deptName,
    description: 'Test department',
  });

  const { user, token } = await createUserWithToken({
    name,
    email,
    role: 'doctor',
  });

  const weeklyAvailability = WEEKDAYS.map((day) => ({
    day,
    startTime: '09:00',
    endTime: '17:00',
  }));

  const doctorProfile = await DoctorProfile.create({
    user: user._id,
    department: department._id,
    specialization: 'General Physician',
    experienceYears: 5,
    consultationFee,
    slotDurationMins,
    weeklyAvailability,
  });

  return { user, token, department, doctorProfile };
}

export function getFutureDateStr(daysAhead = 3) {
  return addDaysToDateStr(getClinicNow().dateStr, daysAhead);
}

export { app, request };
