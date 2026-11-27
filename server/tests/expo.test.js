const request = require('supertest');
const app = require('../src/app');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const Expo = require('../src/models/Expo');
const AttendeeRegistration = require('../src/models/AttendeeRegistration');
const Ticket = require('../src/models/Ticket');

let adminToken, attendeeToken, expoId;

beforeAll(async () => {
  await connectDB();
  await User.create({ name: 'Admin', email: 'admin2@test.com', password: 'AdminPass1', role: 'admin' });
  await User.create({ name: 'Attendee', email: 'att2@test.com', password: 'Attendee1', role: 'attendee' });
  const login = async (email, password) =>
    (await request(app).post('/api/auth/login').send({ email, password })).body.data.token;
  adminToken = await login('admin2@test.com', 'AdminPass1');
  attendeeToken = await login('att2@test.com', 'Attendee1');
});

describe('Expos & Registration flow', () => {
  it('admin creates and publishes an expo', async () => {
    const create = await request(app).post('/api/expos')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Test Expo', startDate: new Date(Date.now() + 86400000).toISOString(),
        endDate: new Date(Date.now() + 2 * 86400000).toISOString(),
        category: 'Technology', status: 'published', venue: 'Test Hall', location: 'Test City',
      });
    expect(create.statusCode).toBe(201);
    expoId = create.body.data._id;

    const pub = await request(app).post(`/api/expos/${expoId}/publish`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(pub.statusCode).toBe(200);
  });

  it('public can list published expos', async () => {
    const res = await request(app).get('/api/expos?status=published');
    expect(res.statusCode).toBe(200);
    expect(res.body.data.items.length).toBeGreaterThan(0);
  });

  it('attendee registers once; duplicate is rejected', async () => {
    const first = await request(app).post(`/api/registrations/expos/${expoId}/register`)
      .set('Authorization', `Bearer ${attendeeToken}`);
    expect(first.statusCode).toBe(201);

    const dup = await request(app).post(`/api/registrations/expos/${expoId}/register`)
      .set('Authorization', `Bearer ${attendeeToken}`);
    expect(dup.statusCode).toBe(409);
  });

  it('ticket is generated and retrievable by owner only', async () => {
    const reg = await AttendeeRegistration.findOne({ expo: expoId });
    const ticket = await Ticket.findOne({ registration: reg._id });
    expect(ticket).toBeTruthy();
    expect(ticket.ticketNumber).toMatch(/^TKT-/);

    const res = await request(app).get(`/api/registrations/${reg._id}/ticket`)
      .set('Authorization', `Bearer ${attendeeToken}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.data.ticket.qrCode).toBeTruthy();
  });

  it('admin check-in marks ticket used', async () => {
    const ticket = await Ticket.findOne({ expo: expoId });
    const res = await request(app).post('/api/registrations/check-in')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketNumber: ticket.ticketNumber });
    expect(res.statusCode).toBe(200);

    const again = await request(app).post('/api/registrations/check-in')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketNumber: ticket.ticketNumber });
    expect(again.statusCode).toBe(409);
  });

  it('attendee cannot access admin registration list', async () => {
    const res = await request(app).get('/api/registrations').set('Authorization', `Bearer ${attendeeToken}`);
    expect(res.statusCode).toBe(403);
  });
});

describe('Booth double-booking protection', () => {
  it('rejects duplicate booth number in same hall', async () => {
    const expo = await Expo.findById(expoId);
    const hallRes = await request(app).post('/api/booths/halls')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ expo: expoId, name: 'Hall Test', floor: 'Ground' });
    expect(hallRes.statusCode).toBe(201);
    const hallId = hallRes.body.data._id;

    const b1 = await request(app).post('/api/booths')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ hall: hallId, boothNumber: 'A1', size: 'M', price: 100 });
    expect(b1.statusCode).toBe(201);

    const b2 = await request(app).post('/api/booths')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ hall: hallId, boothNumber: 'A1', size: 'M', price: 100 });
    expect(b2.statusCode).toBe(409);
  });
});
