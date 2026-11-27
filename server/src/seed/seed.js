/**
 * EventSphere seed script.
 * Creates demo admin (env DEMO_ADMIN_EMAIL/PASSWORD), demo users, a published expo,
 * halls + booths, sessions/speakers, exhibitor profile + application, attendee registrations.
 * Idempotent: safe to run multiple times.
 */
require('dotenv').config();
const connectDB = require('../config/db');
const config = require('../config');

const User = require('../models/User');
const Expo = require('../models/Expo');
const { Hall, Booth } = require('../models/Booth');
const { Speaker, Session } = require('../models/Session');
const ExhibitorProfile = require('../models/ExhibitorProfile');
const ExhibitorApplication = require('../models/ExhibitorApplication');
const AttendeeRegistration = require('../models/AttendeeRegistration');
const Ticket = require('../models/Ticket');

const DAY = 86400000;

const run = async () => {
  await connectDB();
  console.log('Seeding EventSphere demo data...');

  // ---- Users ----
  // NOTE: use findOne + create (not findOneAndUpdate) so the pre('save')
  // bcrypt hashing hook runs on passwords.
  const upsertUser = async (data) => {
    const existing = await User.findOne({ email: data.email });
    if (existing) return existing;
    return User.create({ ...data, emailVerified: true });
  };

  const admin = await upsertUser({
    name: 'EventSphere Admin', email: config.demoAdmin.email,
    password: config.demoAdmin.password, role: 'admin',
  });

  const exhibitorUser = await upsertUser({
    name: 'NovaTech Exhibitor', email: 'exhibitor@eventsphere.demo',
    password: 'Exhibitor@123', role: 'exhibitor',
  });

  const attendeeUsers = [];
  for (let i = 1; i <= 5; i++) {
    attendeeUsers.push(await upsertUser({
      name: `Demo Attendee ${i}`, email: `attendee${i}@eventsphere.demo`,
      password: 'Attendee@123', role: 'attendee',
    }));
  }

  // ---- Expo ----
  const expo = await Expo.findOneAndUpdate(
    { slug: 'techconnect-2026-summit' },
    {
      $setOnInsert: {
        title: 'TechConnect 2026 Summit',
        slug: 'techconnect-2026-summit',
        description: 'The premier technology expo connecting innovators, startups and enterprises. Three days of keynotes, workshops and exhibition halls.',
        theme: 'Innovation at Scale',
        category: 'Technology',
        startDate: new Date(Date.now() + 30 * DAY),
        endDate: new Date(Date.now() + 32 * DAY),
        venue: 'Grand Convention Center',
        location: 'Downtown Tech District',
        registrationOpensAt: new Date(Date.now() - 10 * DAY),
        registrationClosesAt: new Date(Date.now() + 25 * DAY),
        capacity: 500,
        status: 'published',
        organizer: admin._id,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // ---- Halls & Booths ----
  let hall = await Hall.findOne({ expo: expo._id, name: 'Hall A - Main' });
  if (!hall) hall = await Hall.create({ expo: expo._id, name: 'Hall A - Main', floor: 'Ground', capacity: 120 });

  const boothCount = await Booth.countDocuments({ expo: expo._id });
  if (boothCount === 0) {
    const booths = [];
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 6; col++) {
        const num = `${String.fromCharCode(65 + row)}${col + 1}`;
        booths.push({
          hall: hall._id, expo: expo._id, boothNumber: num,
          size: col % 3 === 0 ? 'L' : 'M', type: col === 5 ? 'corner' : 'standard',
          price: col === 5 ? 2500 : 1500,
          x: col * 3, y: row * 3, width: 2.4, height: 2.4,
        });
      }
    }
    await Booth.insertMany(booths);
  }

  // ---- Speakers & Sessions ----
  let speaker = await Speaker.findOne({ email: 'dr.sarah@eventsphere.demo' });
  if (!speaker) {
    speaker = await Speaker.create({
      name: 'Dr. Sarah Chen', title: 'CTO', organization: 'NovaTech',
      bio: 'Award-winning technologist specializing in distributed systems and AI infrastructure.',
      email: 'dr.sarah@eventsphere.demo',
    });
  }
  const sessionCount = await Session.countDocuments({ expo: expo._id });
  if (sessionCount === 0) {
    const base = expo.startDate;
    await Session.create([
      { expo: expo._id, title: 'Opening Keynote: The Future of Edge Computing', speaker: speaker._id, type: 'keynote', room: 'Main Stage', location: 'Hall A', startTime: new Date(base.getTime() + 9 * 3600000), endTime: new Date(base.getTime() + 10 * 3600000), capacity: 300 },
      { expo: expo._id, title: 'Workshop: Building Production-Ready MERN Apps', type: 'workshop', room: 'Workshop Room 1', location: 'Hall B', startTime: new Date(base.getTime() + 11 * 3600000), endTime: new Date(base.getTime() + 13 * 3600000), capacity: 50 },
      { expo: expo._id, title: 'Panel: AI Ethics in Enterprise', type: 'panel', room: 'Main Stage', location: 'Hall A', startTime: new Date(base.getTime() + 14 * 3600000), endTime: new Date(base.getTime() + 15 * 3600000), capacity: 200 },
    ]);
  }

  // ---- Exhibitor profile + application ----
  let profile = await ExhibitorProfile.findOne({ user: exhibitorUser._id });
  if (!profile) {
    profile = await ExhibitorProfile.create({
      user: exhibitorUser._id, companyName: 'NovaTech Solutions', category: 'Technology',
      description: 'Enterprise software and cloud infrastructure provider.',
      website: 'https://novatech.demo', email: 'hello@novatech.demo', phone: '+1-555-0100',
      products: [{ name: 'CloudScale', description: 'Auto-scaling container platform' }, { name: 'DataPulse', description: 'Real-time analytics engine' }],
      isVerified: true,
    });
  }
  let application = await ExhibitorApplication.findOne({ expo: expo._id, exhibitor: exhibitorUser._id });
  if (!application) {
    application = await ExhibitorApplication.create({
      expo: expo._id, exhibitor: exhibitorUser._id, profile: profile._id,
      companyName: profile.companyName, category: profile.category,
      pitch: 'We would like to showcase our cloud platform to enterprise attendees.',
      status: 'approved', reviewedBy: admin._id, reviewedAt: new Date(),
      history: [{ action: 'application.approved', by: admin._id, note: 'Verified exhibitor' }],
    });
  }

  // Assign first booth to approved application
  const firstBooth = await Booth.findOne({ expo: expo._id, status: 'available' });
  if (firstBooth && !application.booth) {
    await Booth.findByIdAndUpdate(firstBooth._id, { status: 'occupied', assignedTo: exhibitorUser._id, application: application._id });
    await ExhibitorApplication.findByIdAndUpdate(application._id, { booth: firstBooth._id });
  }

  // ---- Attendee registrations + tickets ----
  for (const u of attendeeUsers) {
    const existing = await AttendeeRegistration.findOne({ expo: expo._id, attendee: u._id });
    if (!existing) {
      const reg = await AttendeeRegistration.create({ expo: expo._id, attendee: u._id, ticketType: 'general', status: 'registered' });
      await Ticket.create({ registration: reg._id, expo: expo._id, attendee: u._id });
    }
  }

  console.log('Seed complete.');
  console.log('Demo accounts:');
  console.log(`  Admin:      ${config.demoAdmin.email} / ${config.demoAdmin.password}`);
  console.log('  Exhibitor:  exhibitor@eventsphere.demo / Exhibitor@123');
  console.log('  Attendees:  attendee1..5@eventsphere.demo / Attendee@123');
  process.exit(0);
};

run().catch((err) => { console.error(err); process.exit(1); });
