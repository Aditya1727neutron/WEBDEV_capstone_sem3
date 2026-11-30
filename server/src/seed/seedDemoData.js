import { connectDB, disconnectDB } from '../config/db.js';
import env from '../config/env.js';
import Appointment from '../models/Appointment.js';
import Department from '../models/Department.js';
import DoctorProfile from '../models/DoctorProfile.js';
import Payment from '../models/Payment.js';
import Prescription from '../models/Prescription.js';
import User from '../models/User.js';
import { addDaysToDateStr, getClinicNow, parseDateOnlyUTC, WEEKDAYS } from '../utils/dateUtils.js';
import { ensureAdminSeed } from './seedAdmin.js';

const FULL_WEEK_SCHEDULE = WEEKDAYS.filter((day) => day !== 'Sunday').map((day) => ({
  day,
  startTime: '09:00',
  endTime: '17:00',
}));

const EXTENDED_SCHEDULE = WEEKDAYS.map((day) => ({
  day,
  startTime: '09:00',
  endTime: '20:00',
}));

async function upsertDepartment(name, description) {
  let dept = await Department.findOne({ name });
  if (!dept) {
    dept = await Department.create({ name, description });
  }
  return dept;
}

async function upsertUser({ name, email, password, phone, role }) {
  let user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    const passwordHash = await User.hashPassword(password);
    user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      phone,
      role,
      isActive: true,
    });
  }
  return user;
}

async function upsertDoctor(userData, profileData) {
  const user = await upsertUser({ ...userData, role: 'doctor' });
  let profile = await DoctorProfile.findOne({ user: user._id });
  if (!profile) {
    profile = await DoctorProfile.create({
      user: user._id,
      ...profileData,
    });
  }
  return { user, profile };
}

export async function seedDemoData() {
  await connectDB();
  await ensureAdminSeed();

  // 3 Departments
  const cardiology = await upsertDepartment(
    'Cardiology',
    'Heart health, hypertension, ECG evaluation, and preventive cardiac care.'
  );
  const dermatology = await upsertDepartment(
    'Dermatology',
    'Skin, hair, nail disorders, allergy testing, and clinical dermatology.'
  );
  const generalMed = await upsertDepartment(
    'General Medicine',
    'Primary care, acute fever & infections, diabetes, and preventive health checkups.'
  );

  // 4 Doctors
  const drMeera = await upsertDoctor(
    {
      name: 'Meera Nair',
      email: 'meera.nair@clinicq.in',
      password: 'Doctor@123',
      phone: '9845011111',
    },
    {
      department: cardiology._id,
      specialization: 'Interventional Cardiologist',
      experienceYears: 12,
      consultationFee: 800,
      bio: 'MD, DM Cardiology. Specialist in preventive cardiology, blood pressure management, and lipid disorders.',
      slotDurationMins: 15,
      weeklyAvailability: EXTENDED_SCHEDULE,
    }
  );

  const drRohan = await upsertDoctor(
    {
      name: 'Rohan Deshmukh',
      email: 'rohan.deshmukh@clinicq.in',
      password: 'Doctor@123',
      phone: '9845022222',
    },
    {
      department: generalMed._id,
      specialization: 'Senior General Physician',
      experienceYears: 9,
      consultationFee: 500,
      bio: 'MBBS, MD Internal Medicine. Focuses on chronic lifestyle conditions, fever management, and metabolic health.',
      slotDurationMins: 15,
      weeklyAvailability: EXTENDED_SCHEDULE,
    }
  );

  const drAnanya = await upsertDoctor(
    {
      name: 'Ananya Verma',
      email: 'ananya.verma@clinicq.in',
      password: 'Doctor@123',
      phone: '9845033333',
    },
    {
      department: dermatology._id,
      specialization: 'Clinical Dermatologist',
      experienceYears: 7,
      consultationFee: 650,
      bio: 'MBBS, DDVL. Treats acne, eczema, hair fall, and dermatological allergies with evidence-based protocols.',
      slotDurationMins: 20,
      weeklyAvailability: FULL_WEEK_SCHEDULE,
    }
  );

  const drKabir = await upsertDoctor(
    {
      name: 'Kabir Malhotra',
      email: 'kabir.malhotra@clinicq.in',
      password: 'Doctor@123',
      phone: '9845044444',
    },
    {
      department: generalMed._id,
      specialization: 'Diabetologist & Family Physician',
      experienceYears: 15,
      consultationFee: 600,
      bio: '15+ years guiding patients with Type-2 diabetes, thyroid disorders, and preventive geriatric care.',
      slotDurationMins: 15,
      weeklyAvailability: FULL_WEEK_SCHEDULE,
    }
  );

  // 1 Receptionist
  await upsertUser({
    name: 'Priya Menon',
    email: 'reception@clinicq.in',
    password: 'Reception@123',
    phone: '9845055555',
    role: 'receptionist',
  });

  // 2 Patients
  const patient1 = await upsertUser({
    name: 'Aarav Sharma',
    email: 'aarav@patient.in',
    password: 'Patient@123',
    phone: '9876500001',
    role: 'patient',
  });

  const patient2 = await upsertUser({
    name: 'Sneha Kulkarni',
    email: 'sneha@patient.in',
    password: 'Patient@123',
    phone: '9876500002',
    role: 'patient',
  });

  // Seed sample appointments only if none exist yet (idempotent)
  const existingAppts = await Appointment.countDocuments();
  if (existingAppts === 0) {
    const todayStr = getClinicNow().dateStr;
    const yesterdayStr = addDaysToDateStr(todayStr, -1);
    const tomorrowStr = addDaysToDateStr(todayStr, 1);

    const createPaidAppt = async ({
      patient,
      doctor,
      dateStr,
      slotStart,
      slotEnd,
      reason,
      status,
      type,
      tokenNumber = null,
      method = 'RAZORPAY',
    }) => {
      const appt = await Appointment.create({
        patient: patient._id,
        doctor: doctor.profile._id,
        date: parseDateOnlyUTC(dateStr),
        slotStart,
        slotEnd,
        reason,
        status,
        type,
        tokenNumber,
        checkedInAt: ['CHECKED_IN', 'IN_PROGRESS', 'COMPLETED'].includes(status)
          ? new Date()
          : null,
        completedAt: status === 'COMPLETED' ? new Date() : null,
      });

      const payment = await Payment.create({
        appointment: appt._id,
        amount: doctor.profile.consultationFee,
        method,
        status: 'PAID',
        razorpayOrderId: method === 'RAZORPAY' ? `order_seed_${appt._id.toString().slice(-8)}` : '',
        razorpayPaymentId: method === 'RAZORPAY' ? `pay_seed_${appt._id.toString().slice(-8)}` : '',
        paidAt: new Date(),
      });

      appt.payment = payment._id;
      await appt.save();
      return appt;
    };

    // Completed yesterday appointment with prescription for patient1
    const completedAppt = await createPaidAppt({
      patient: patient1,
      doctor: drRohan,
      dateStr: yesterdayStr,
      slotStart: '10:00',
      slotEnd: '10:15',
      reason: 'Persistent mild fever and throat discomfort',
      status: 'COMPLETED',
      type: 'ONLINE',
      tokenNumber: 1,
    });

    await Prescription.create({
      appointment: completedAppt._id,
      doctor: drRohan.profile._id,
      patient: patient1._id,
      diagnosis: 'Acute viral upper respiratory tract infection',
      medicines: [
        {
          name: 'Paracetamol 650mg',
          dosage: '1 tablet',
          frequency: 'SOS (max 3 times/day)',
          duration: '3 days',
          notes: 'Take after meals if fever > 100°F',
        },
        {
          name: 'Cetirizine 10mg',
          dosage: '1 tablet',
          frequency: 'Once daily at bedtime',
          duration: '5 days',
          notes: 'May cause mild drowsiness',
        },
      ],
      advice: 'Stay hydrated with warm fluids, rest adequately, and monitor temperature twice daily.',
      followUpDate: parseDateOnlyUTC(addDaysToDateStr(todayStr, 4)),
    });

    // Today's active live queue for Dr. Meera Nair
    await createPaidAppt({
      patient: patient2,
      doctor: drMeera,
      dateStr: todayStr,
      slotStart: '09:30',
      slotEnd: '09:45',
      reason: 'Blood pressure follow-up',
      status: 'IN_PROGRESS',
      type: 'ONLINE',
      tokenNumber: 1,
    });

    await createPaidAppt({
      patient: patient1,
      doctor: drMeera,
      dateStr: todayStr,
      slotStart: '10:00',
      slotEnd: '10:15',
      reason: 'Annual cardiac wellness checkup',
      status: 'CHECKED_IN',
      type: 'ONLINE',
      tokenNumber: 2,
    });

    // Upcoming tomorrow booked appointment
    await createPaidAppt({
      patient: patient1,
      doctor: drAnanya,
      dateStr: tomorrowStr,
      slotStart: '11:00',
      slotEnd: '11:20',
      reason: 'Seasonal skin rash evaluation',
      status: 'BOOKED',
      type: 'ONLINE',
    });

    await createPaidAppt({
      patient: patient2,
      doctor: drKabir,
      dateStr: tomorrowStr,
      slotStart: '11:30',
      slotEnd: '11:45',
      reason: 'HbA1c review and diet consultation',
      status: 'BOOKED',
      type: 'WALK_IN',
      method: 'CASH',
    });
  }

  console.log('\n================ ClinicQ Demo Credentials ================');
  console.log(`Admin:        ${env.seedAdmin.email} / ${env.seedAdmin.password}`);
  console.log('Doctor 1:     meera.nair@clinicq.in / Doctor@123 (Cardiology)');
  console.log('Doctor 2:     rohan.deshmukh@clinicq.in / Doctor@123 (General Medicine)');
  console.log('Doctor 3:     ananya.verma@clinicq.in / Doctor@123 (Dermatology)');
  console.log('Doctor 4:     kabir.malhotra@clinicq.in / Doctor@123 (General Medicine)');
  console.log('Receptionist: reception@clinicq.in / Reception@123');
  console.log('Patient 1:    aarav@patient.in / Patient@123');
  console.log('Patient 2:    sneha@patient.in / Patient@123');
  console.log('==========================================================\n');
}

if (process.argv[1] && process.argv[1].endsWith('seedDemoData.js')) {
  seedDemoData()
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Failed to seed demo data:', err);
      process.exit(1);
    });
}
