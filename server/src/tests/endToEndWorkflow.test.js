import crypto from 'crypto';
import fs from 'fs/promises';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import Appointment from '../models/Appointment.js';
import { expireUnpaidOnlineAppointments } from '../jobs/reminderJob.js';
import { getClinicNow } from '../utils/dateUtils.js';
import {
  app,
  clearTestDB,
  connectTestDB,
  createDoctorFixture,
  createUserWithToken,
  disconnectTestDB,
  getFutureDateStr,
  request,
} from './testHelper.js';

describe('ClinicQ End-to-End Flow: Slots, Payments, Expiry Cron, Queue, PDF, Analytics', () => {
  beforeAll(async () => {
    await connectTestDB('e2e');
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  test('Full payment signature verification, 10-min auto-expiry, queue progression, PDF, and analytics', async () => {
    const admin = await createUserWithToken({ email: 'admin@e2e.in', role: 'admin' });
    const reception = await createUserWithToken({ email: 'rec@e2e.in', role: 'receptionist' });
    const doc = await createDoctorFixture({
      email: 'doc@e2e.in',
      deptName: 'Cardiology E2E',
      consultationFee: 750,
      slotDurationMins: 15,
    });
    const patient = await createUserWithToken({ email: 'pat@e2e.in', role: 'patient' });

    const futureDate = getFutureDateStr(2);
    const slotsRes = await request(app).get(
      `/api/doctors/${doc.doctorProfile._id}/slots?date=${futureDate}`
    );
    expect(slotsRes.status).toBe(200);
    expect(slotsRes.body.data.slots.length).toBeGreaterThan(0);

    // 1. Book an online slot & verify Razorpay HMAC-SHA256
    const bookRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patient.token}`)
      .send({
        doctorId: doc.doctorProfile._id.toString(),
        date: futureDate,
        slotStart: '10:00',
        reason: 'Chest tightness check',
      });
    expect(bookRes.status).toBe(201);
    const apptId = bookRes.body.data.appointment._id;

    const orderRes = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${patient.token}`)
      .send({ appointmentId: apptId });
    expect(orderRes.status).toBe(200);
    const { orderId } = orderRes.body.data;

    // Invalid signature fails with 400
    const badVerify = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${patient.token}`)
      .send({
        appointmentId: apptId,
        razorpay_order_id: orderId,
        razorpay_payment_id: 'pay_test_1',
        razorpay_signature: 'invalid_sig',
      });
    expect(badVerify.status).toBe(400);

    // Valid HMAC-SHA256 signature succeeds
    const validSig = crypto
      .createHmac('sha256', 'clinicq_demo_razorpay_secret')
      .update(`${orderId}|pay_test_1`)
      .digest('hex');
    const goodVerify = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${patient.token}`)
      .send({
        appointmentId: apptId,
        razorpay_order_id: orderId,
        razorpay_payment_id: 'pay_test_1',
        razorpay_signature: validSig,
      });
    expect(goodVerify.status).toBe(200);
    expect(goodVerify.body.data.payment.status).toBe('PAID');

    // 2. Unpaid booking older than 10 mins auto-expires via cron helper
    const staleBook = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patient.token}`)
      .send({
        doctorId: doc.doctorProfile._id.toString(),
        date: futureDate,
        slotStart: '10:15',
      });
    expect(staleBook.status).toBe(201);
    const staleId = staleBook.body.data.appointment._id;
    await Appointment.collection.updateOne(
      { _id: new mongoose.Types.ObjectId(staleId) },
      { $set: { createdAt: new Date(Date.now() - 12 * 60 * 1000) } }
    );
    const expiredCount = await expireUnpaidOnlineAppointments();
    expect(expiredCount).toBe(1);
    const staleAfter = await Appointment.findById(staleId);
    expect(staleAfter.status).toBe('CANCELLED');

    // 3. Walk-in + Queue flow for today
    const todayStr = getClinicNow().dateStr;
    const walkInRes = await request(app)
      .post('/api/reception/walk-in')
      .set('Authorization', `Bearer ${reception.token}`)
      .send({
        patientId: patient.user._id.toString(),
        doctorId: doc.doctorProfile._id.toString(),
        date: todayStr,
        slotStart: '12:00',
        reason: 'Walk-in fever',
        markPaidCash: true,
      });
    expect(walkInRes.status).toBe(201);
    expect(walkInRes.body.data.appointment.tokenNumber).toBe(1);
    const walkInApptId = walkInRes.body.data.appointment._id;

    const myPosBefore = await request(app)
      .get('/api/queue/my-position')
      .set('Authorization', `Bearer ${patient.token}`);
    expect(myPosBefore.status).toBe(200);
    expect(myPosBefore.body.data.positions[0].yourToken).toBe(1);

    const callNextRes = await request(app)
      .patch('/api/queue/call-next')
      .set('Authorization', `Bearer ${doc.token}`)
      .send({});
    expect(callNextRes.status).toBe(200);
    expect(callNextRes.body.data.currentAppointment.status).toBe('IN_PROGRESS');

    // 4. Doctor writes prescription and patient downloads PDF
    const rxRes = await request(app)
      .post('/api/prescriptions')
      .set('Authorization', `Bearer ${doc.token}`)
      .send({
        appointmentId: walkInApptId,
        diagnosis: 'Mild seasonal viral fever',
        medicines: [
          {
            name: 'Dolo 650',
            dosage: '1 tablet',
            frequency: 'Twice daily',
            duration: '3 days',
          },
        ],
        advice: 'Hydrate well and rest.',
      });
    expect(rxRes.status).toBe(201);
    const rxId = rxRes.body.data.prescription._id;

    const pdfRes = await request(app)
      .get(`/api/prescriptions/${rxId}/pdf`)
      .set('Authorization', `Bearer ${patient.token}`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
    expect(pdfRes.body.toString('utf8', 0, 4)).toBe('%PDF');

    // 5. Patient uploads medical report & fetches own reports
    const reportRes = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${patient.token}`)
      .field('title', 'Blood Test CBC')
      .field('appointmentId', walkInApptId)
      .attach('file', Buffer.from('%PDF-1.4 mock report pdf content'), {
        filename: 'cbc-report.pdf',
        contentType: 'application/pdf',
      });
    expect(reportRes.status).toBe(201);
    expect(reportRes.body.data.report.title).toBe('Blood Test CBC');

    const myReportsRes = await request(app)
      .get('/api/reports/my')
      .set('Authorization', `Bearer ${patient.token}`);
    expect(myReportsRes.status).toBe(200);
    expect(myReportsRes.body.data.reports.length).toBe(1);

    // Clean up local test upload file if created
    const pubId = reportRes.body.data.report.publicId;
    if (pubId.startsWith('local:')) {
      const uploadsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');
      await fs.unlink(path.join(uploadsDir, pubId.replace('local:', ''))).catch(() => null);
    }

    // 6. Admin analytics aggregates paid transactions and top doctors
    const analyticsRes = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.summary.totalRevenue).toBe(1500); // 750 online + 750 cash
    expect(analyticsRes.body.data.topDoctors.length).toBeGreaterThanOrEqual(1);
  });
});
