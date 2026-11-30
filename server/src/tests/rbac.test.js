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

describe('Role-Based Access Control (RBAC) & Data Scoping', () => {
  beforeAll(async () => {
    await connectTestDB('rbac');
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  test('Patient is forbidden from admin, doctor, and receptionist endpoints', async () => {
    const { token: patientToken } = await createUserWithToken({
      email: 'patient1@test.in',
      role: 'patient',
    });

    const [adminRes, docRes, receptionRes] = await Promise.all([
      request(app)
        .get('/api/admin/analytics')
        .set('Authorization', `Bearer ${patientToken}`),
      request(app)
        .patch('/api/queue/call-next')
        .set('Authorization', `Bearer ${patientToken}`),
      request(app)
        .get('/api/reception/queue')
        .set('Authorization', `Bearer ${patientToken}`),
    ]);

    expect(adminRes.status).toBe(403);
    expect(docRes.status).toBe(403);
    expect(receptionRes.status).toBe(403);
  });

  test('Doctor can only access own patients history and write prescriptions for own appointments', async () => {
    const docA = await createDoctorFixture({ email: 'doca@test.in', deptName: 'DeptA' });
    const docB = await createDoctorFixture({ email: 'docb@test.in', deptName: 'DeptB' });
    const { user: patient, token: patientToken } = await createUserWithToken({
      email: 'pat@test.in',
      role: 'patient',
    });

    const dateStr = getFutureDateStr(2);
    const bookRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patientToken}`)
      .send({
        doctorId: docA.doctorProfile._id.toString(),
        date: dateStr,
        slotStart: '10:00',
        reason: 'Checkup',
      });
    expect(bookRes.status).toBe(201);
    const apptId = bookRes.body.data.appointment._id;

    // Doctor B has no relationship with patient -> 403
    const historyForbidden = await request(app)
      .get(`/api/doctor/patients/${patient._id}/history`)
      .set('Authorization', `Bearer ${docB.token}`);
    expect(historyForbidden.status).toBe(403);

    // Doctor B cannot write prescription for Doctor A's appointment -> 403
    const rxForbidden = await request(app)
      .post('/api/prescriptions')
      .set('Authorization', `Bearer ${docB.token}`)
      .send({
        appointmentId: apptId,
        diagnosis: 'Test',
        medicines: [{ name: 'Med', dosage: '1 tab', frequency: 'OD', duration: '3d' }],
      });
    expect(rxForbidden.status).toBe(403);

    // Doctor A CAN access history
    const historyOk = await request(app)
      .get(`/api/doctor/patients/${patient._id}/history`)
      .set('Authorization', `Bearer ${docA.token}`);
    expect(historyOk.status).toBe(200);
  });
});
