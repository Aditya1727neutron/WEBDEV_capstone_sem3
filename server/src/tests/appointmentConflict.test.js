import Appointment from '../models/Appointment.js';
import { parseDateOnlyUTC } from '../utils/dateUtils.js';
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

describe('Appointment Booking Conflicts & Partial Unique Index', () => {
  beforeAll(async () => {
    await connectTestDB('conflict');
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  test('Simultaneous bookings of the same doctor slot result in one 201 and one 409 Conflict', async () => {
    const { doctorProfile } = await createDoctorFixture({
      email: 'concurrent.doc@test.in',
      deptName: 'Cardiology Concurrent',
    });

    const p1 = await createUserWithToken({ email: 'p1@test.in', role: 'patient' });
    const p2 = await createUserWithToken({ email: 'p2@test.in', role: 'patient' });

    const targetDate = getFutureDateStr(3);
    const payload = {
      doctorId: doctorProfile._id.toString(),
      date: targetDate,
      slotStart: '10:30',
      reason: 'Simultaneous booking test',
    };

    const [res1, res2] = await Promise.all([
      request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${p1.token}`)
        .send(payload),
      request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${p2.token}`)
        .send(payload),
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const count = await Appointment.countDocuments({
      doctor: doctorProfile._id,
      date: parseDateOnlyUTC(targetDate),
      slotStart: '10:30',
      status: { $ne: 'CANCELLED' },
    });
    expect(count).toBe(1);
  });

  test('Cancelled slot becomes bookable again due to partial unique index', async () => {
    const { doctorProfile } = await createDoctorFixture({
      email: 'rebook.doc@test.in',
      deptName: 'Dermatology Rebook',
    });
    const p1 = await createUserWithToken({ email: 'rebook1@test.in', role: 'patient' });
    const p2 = await createUserWithToken({ email: 'rebook2@test.in', role: 'patient' });

    const targetDate = getFutureDateStr(4);
    const book1 = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${p1.token}`)
      .send({
        doctorId: doctorProfile._id.toString(),
        date: targetDate,
        slotStart: '11:00',
      });
    expect(book1.status).toBe(201);

    const cancelRes = await request(app)
      .patch(`/api/appointments/${book1.body.data.appointment._id}/cancel`)
      .set('Authorization', `Bearer ${p1.token}`)
      .send({ cancelReason: 'Plans changed' });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.appointment.status).toBe('CANCELLED');

    const book2 = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${p2.token}`)
      .send({
        doctorId: doctorProfile._id.toString(),
        date: targetDate,
        slotStart: '11:00',
      });
    expect(book2.status).toBe(201);
  });

  test('Patient cannot hold two active appointments at the same date and time across doctors', async () => {
    const doc1 = await createDoctorFixture({ email: 'd1@test.in', deptName: 'Dept1' });
    const doc2 = await createDoctorFixture({ email: 'd2@test.in', deptName: 'Dept2' });
    const p1 = await createUserWithToken({ email: 'doublepat@test.in', role: 'patient' });

    const targetDate = getFutureDateStr(3);
    const res1 = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${p1.token}`)
      .send({
        doctorId: doc1.doctorProfile._id.toString(),
        date: targetDate,
        slotStart: '09:30',
      });
    expect(res1.status).toBe(201);

    const res2 = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${p1.token}`)
      .send({
        doctorId: doc2.doctorProfile._id.toString(),
        date: targetDate,
        slotStart: '09:30',
      });
    expect(res2.status).toBe(409);
  });
});
