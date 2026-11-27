const AppError = require('../utils/AppError');
const regRepo = require('../repositories/registrationRepository');
const expoRepo = require('../repositories/expoRepository');
const userRepo = require('../repositories/userRepository');
const mongoose = require('mongoose');
const activityRepo = require('../repositories/activityRepository');
const notificationService = require('./notificationService');

const isRegistrationOpen = (expo) => {
  const now = new Date();
  if (expo.status !== 'published') return 'Expo is not open for registration';
  if (expo.registrationOpensAt && now < expo.registrationOpensAt) return 'Registration has not opened yet';
  if (expo.registrationClosesAt && now > expo.registrationClosesAt) return 'Registration is closed';
  return null;
};

const register = async (expoId, userId, { ticketType = 'general' } = {}) => {
  const expo = await expoRepo.findById(expoId);
  if (!expo) throw new AppError('Expo not found', 404);
  const closedReason = isRegistrationOpen(expo);
  if (closedReason) throw new AppError(closedReason, 400);

  const existing = await regRepo.findRegistration(expoId, userId);
  if (existing && existing.status !== 'cancelled') throw new AppError('You are already registered for this expo', 409);

  // capacity check inside transaction
  const session = await mongoose.startSession();
  let registration;
  try {
    await session.withTransaction(async () => {
      const count = await regRepo.count({ expo: expoId, status: { $ne: 'cancelled' } });
      if (expo.capacity > 0 && count >= expo.capacity) throw new AppError('Expo registration capacity reached', 409);
      registration = await regRepo.createRegistration({ expo: expoId, attendee: userId, ticketType, status: 'registered' });
      await regRepo.createTicket({ registration: registration._id, expo: expoId, attendee: userId });
    });
  } finally {
    await session.endSession();
  }

  await activityRepo.log({ actor: userId, action: 'registration.created', entity: 'AttendeeRegistration', entityId: registration._id, meta: { expo: expoId } });
  return registration;
};

const getTicket = async (registrationId, userId) => {
  const reg = await regRepo.findById(registrationId);
  if (!reg) throw new AppError('Registration not found', 404);
  const isOwner = reg.attendee._id?.toString() === userId.toString() || reg.attendee.toString() === userId.toString();
  if (!isOwner) throw new AppError('Forbidden', 403);
  const ticket = await regRepo.findTicketByRegistration(registrationId);
  if (!ticket) throw new AppError('Ticket not found', 404);
  return { registration: reg, ticket };
};

const listMine = async (userId, page, limit) => {
  const regs = await regRepo.list({ attendee: userId, page, limit });
  const total = await regRepo.count({ attendee: userId });
  return { items: regs, total, page: page.page, limit: page.limit };
};

const checkIn = async (ticketNumber, adminId) => {
  const ticket = await regRepo.findTicketByNumber(ticketNumber);
  if (!ticket) throw new AppError('Ticket not found', 404);
  if (ticket.status !== 'valid') throw new AppError('Ticket already used or cancelled', 409);
  const reg = await regRepo.findById(ticket.registration);
  await regRepo.updateById(reg._id, { status: 'checked_in', checkedInAt: new Date(), checkedInBy: adminId });
  const Ticket = require('../models/Ticket');
  await Ticket.findByIdAndUpdate(ticket._id, { status: 'used', usedAt: new Date() });
  await notificationService.create({
    user: reg.attendee._id || reg.attendee, expo: reg.expo._id || reg.expo,
    type: 'registration', title: 'Checked in', body: `You have been checked in to ${reg.expo.title}.`,
    link: '/attendee/tickets',
  });
  return { ticketNumber, expo: reg.expo.title, attendee: reg.attendee.name };
};

const exportCsv = async (expoId) => {
  const regs = await regRepo.list({ expo: expoId, page: { skip: 0, limit: 10000 } });
  const header = 'Name,Email,Ticket Type,Status,Registered At\n';
  const rows = regs.map((r) =>
    [r.attendee.name, r.attendee.email, r.ticketType, r.status, r.createdAt].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')
  ).join('\n');
  return header + rows;
};

module.exports = { register, getTicket, listMine, checkIn, exportCsv, isRegistrationOpen };
