const request = require('supertest');
const app = require('../src/app');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');

let adminToken, attendeeToken, exhibitorToken;

beforeAll(async () => {
  await connectDB();
  // seed test users directly
  await User.create({ name: 'Admin', email: 'admin@test.com', password: 'AdminPass1', role: 'admin' });
  await User.create({ name: 'Attendee', email: 'att@test.com', password: 'Attendee1', role: 'attendee' });
  await User.create({ name: 'Exhibitor', email: 'exh@test.com', password: 'Exhibitor1', role: 'exhibitor' });

  const login = async (email, password) =>
    (await request(app).post('/api/auth/login').send({ email, password })).body.data.token;

  adminToken = await login('admin@test.com', 'AdminPass1');
  attendeeToken = await login('att@test.com', 'Attendee1');
  exhibitorToken = await login('exh@test.com', 'Exhibitor1');
});

describe('Auth', () => {
  it('registers a new attendee', async () => {
    const res = await request(app).post('/api/auth/register')
      .send({ name: 'New User', email: 'new@test.com', password: 'Password1', role: 'attendee' });
    expect(res.statusCode).toBe(201);
    expect(res.body.data.user.role).toBe('attendee');
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('does not allow self-registering as admin', async () => {
    // validator rejects 'admin' role outright; service also force-downgrades it
    const res = await request(app).post('/api/auth/register')
      .send({ name: 'Sneaky', email: 'sneaky@test.com', password: 'Password1', role: 'admin' });
    expect([400, 201]).toContain(res.statusCode);
    if (res.statusCode === 201) expect(res.body.data.user.role).toBe('attendee');
    const sneaky = await User.findOne({ email: 'sneaky@test.com' });
    if (sneaky) expect(sneaky.role).not.toBe('admin');
  });

  it('rejects duplicate email', async () => {
    const res = await request(app).post('/api/auth/register')
      .send({ name: 'Dup', email: 'att@test.com', password: 'Password1' });
    expect(res.statusCode).toBe(409);
  });

  it('rejects invalid credentials', async () => {
    const res = await request(app).post('/api/auth/login')
      .send({ email: 'att@test.com', password: 'wrong' });
    expect(res.statusCode).toBe(401);
  });

  it('validates input', async () => {
    const res = await request(app).post('/api/auth/register')
      .send({ name: '', email: 'bad', password: 'short' });
    expect(res.statusCode).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  it('returns profile for authenticated user', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${attendeeToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.email).toBe('att@test.com');
  });

  it('rejects unauthenticated profile access', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.statusCode).toBe(401);
  });
});

describe('Role authorization', () => {
  it('blocks attendee from admin expo creation', async () => {
    const res = await request(app).post('/api/expos')
      .set('Authorization', `Bearer ${attendeeToken}`)
      .send({ title: 'X', startDate: new Date(), endDate: new Date() });
    expect(res.statusCode).toBe(403);
  });

  it('blocks exhibitor from admin analytics', async () => {
    const res = await request(app).get('/api/analytics/overview')
      .set('Authorization', `Bearer ${exhibitorToken}`);
    expect(res.statusCode).toBe(403);
  });
});
