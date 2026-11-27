const expoRepo = require('../repositories/expoRepository');
const regRepo = require('../repositories/registrationRepository');
const exhibitorRepo = require('../repositories/exhibitorRepository');
const boothRepo = require('../repositories/boothRepository');
const sessionRepo = require('../repositories/sessionRepository');
const userRepo = require('../repositories/userRepository');
const activityRepo = require('../repositories/activityRepository');
const { Types } = require('mongoose');

const overview = async () => {
  const [events, attendees, exhibitors, pendingApps, upcomingEvents] = await Promise.all([
    expoRepo.count({}),
    userRepo.count({ role: 'attendee' }),
    userRepo.count({ role: 'exhibitor' }),
    exhibitorRepo.countApplications({ status: 'pending' }),
    expoRepo.list({ status: 'published', upcoming: true, page: 1, limit: 5 }),
  ]);
  const boothStats = await Promise.all(
    (await expoRepo.list({ page: 1, limit: 10 })).items.map((e) => boothRepo.boothStats(e._id))
  );
  const booths = boothStats.reduce((acc, s) => {
    Object.entries(s.byStatus).forEach(([k, v]) => { acc[k] = (acc[k] || 0) + v; });
    acc.total += s.total;
    return acc;
  }, { total: 0 });
  const recentActivity = await activityRepo.recent(10);
  return { events, attendees, exhibitors, pendingApplications: pendingApps, booths, upcomingEvents: upcomingEvents.items, recentActivity };
};

const registrationChart = async (days = 30) => {
  const since = new Date(Date.now() - days * 86400000);
  return regRepo.list({ page: { skip: 0, limit: 10000 } }).then(async (regs) => {
    const recent = regs.filter((r) => new Date(r.createdAt) >= since);
    const byDay = {};
    recent.forEach((r) => {
      const d = new Date(r.createdAt).toISOString().slice(0, 10);
      byDay[d] = (byDay[d] || 0) + 1;
    });
    return Object.entries(byDay).map(([date, count]) => ({ date, count })).sort((a, b) => a.date.localeCompare(b.date));
  });
};

const expoPerformance = async () => {
  const expos = await expoRepo.list({ page: 1, limit: 50 });
  const data = [];
  for (const e of expos.items) {
    const [regs, apps, booths] = await Promise.all([
      regRepo.count({ expo: e._id, status: { $ne: 'cancelled' } }),
      exhibitorRepo.countApplications({ expo: e._id, status: 'approved' }),
      boothRepo.countBooths({ expo: e._id }),
    ]);
    data.push({ title: e.title, registrations: regs, exhibitors: apps, booths, status: e.status });
  }
  return data;
};

const popularSessions = async (expoId) => {
  const sessions = await sessionRepo.listSessions({ expo: expoId, page: { skip: 0, limit: 500 } });
  // popularity proxy: attendee bookmarks per session
  const SessionBookmark = require('../models/SessionBookmark');
  const counts = await SessionBookmark.aggregate([{ $group: { _id: '$session', count: { $sum: 1 } } }]);
  const map = new Map(counts.map((c) => [c._id.toString(), c.count]));
  return sessions.map((s) => ({ title: s.title, speaker: s.speaker?.name, startTime: s.startTime, bookmarks: map.get(s._id.toString()) || 0 }))
    .sort((a, b) => b.bookmarks - a.bookmarks).slice(0, 10);
};

const boothOccupancy = async (expoId) => boothRepo.boothStats(expoId);

const attendeeReport = async (expoId) => {
  const regs = await regRepo.list({ expo: expoId, page: { skip: 0, limit: 10000 } });
  const byType = {};
  regs.forEach((r) => { byType[r.ticketType] = (byType[r.ticketType] || 0) + 1; });
  return { total: regs.length, byType, registrations: regs };
};

const attendance = async (expoId) => {
  const regs = await regRepo.list({ expo: expoId, page: { skip: 0, limit: 10000 } });
  const active = regs.filter((r) => r.status !== 'cancelled');
  const checkedIn = active.filter((r) => r.status === 'checked_in');
  return {
    registered: active.length,
    checkedIn: checkedIn.length,
    yetToArrive: active.length - checkedIn.length,
    cancelled: regs.length - active.length,
    attendanceRate: active.length ? Math.round((checkedIn.length / active.length) * 100) : 0,
  };
};

const csvEscape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

const reportCsv = async (type, expoId) => {
  if (type === 'attendees') {
    const regs = await regRepo.list({ expo: expoId, page: { skip: 0, limit: 10000 } });
    const rows = regs.map((r) => [r.attendee.name, r.attendee.email, r.ticketType, r.status, r.createdAt].map(csvEscape).join(','));
    return ['Name,Email,TicketType,Status,RegisteredAt', ...rows].join('\n');
  }
  if (type === 'exhibitors') {
    const apps = await exhibitorRepo.listApplications({ expo: expoId, page: { skip: 0, limit: 10000 } });
    const rows = apps.map((a) => [a.companyName, a.exhibitor.email, a.category, a.status, a.booth?.boothNumber || ''].map(csvEscape).join(','));
    return ['Company,Email,Category,Status,Booth', ...rows].join('\n');
  }
  if (type === 'booths') {
    const booths = await boothRepo.listBooths({ expo: expoId, page: { skip: 0, limit: 10000 } });
    const rows = booths.map((b) => [b.boothNumber, b.hall?.name, b.size, b.type, b.price, b.status, b.assignedTo?.name || ''].map(csvEscape).join(','));
    return ['Booth,Hall,Size,Type,Price,Status,AssignedTo', ...rows].join('\n');
  }
  throw new Error('Unknown report type');
};

module.exports = { overview, registrationChart, expoPerformance, popularSessions, boothOccupancy, attendeeReport, attendance, reportCsv };
