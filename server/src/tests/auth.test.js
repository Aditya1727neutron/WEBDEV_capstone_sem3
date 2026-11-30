import {
  app,
  clearTestDB,
  connectTestDB,
  createUserWithToken,
  disconnectTestDB,
  request,
} from './testHelper.js';

describe('Auth API', () => {
  beforeAll(async () => {
    await connectTestDB('auth');
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  test('POST /api/auth/register creates a patient and returns JWT without passwordHash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Riya Patel',
      email: 'riya@example.com',
      password: 'Password@123',
      phone: '9876543210',
      role: 'admin', // should be ignored; public registration is always patient
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.role).toBe('patient');
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  test('POST /api/auth/register rejects duplicate email with 409', async () => {
    await createUserWithToken({ email: 'dup@example.com' });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Another User',
      email: 'dup@example.com',
      password: 'Password@123',
      phone: '9876500000',
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/auth/login succeeds for valid credentials and rejects wrong password', async () => {
    await createUserWithToken({
      email: 'login@example.com',
      password: 'Secret@123',
      role: 'patient',
    });

    const badRes = await request(app).post('/api/auth/login').send({
      email: 'login@example.com',
      password: 'WrongPassword',
    });
    expect(badRes.status).toBe(401);

    const goodRes = await request(app).post('/api/auth/login').send({
      email: 'login@example.com',
      password: 'Secret@123',
    });
    expect(goodRes.status).toBe(200);
    expect(goodRes.body.data.token).toBeTruthy();
  });

  test('GET /api/auth/me requires valid JWT and blocks deactivated users', async () => {
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const { token } = await createUserWithToken({
      email: 'active@example.com',
      isActive: true,
    });
    const okRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.user.email).toBe('active@example.com');

    const { token: blockedToken } = await createUserWithToken({
      email: 'blocked@example.com',
      isActive: false,
    });
    const blockedRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${blockedToken}`);
    expect(blockedRes.status).toBe(403);
  });
});
