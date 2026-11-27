const AppError = require('../utils/AppError');
const messageRepo = require('../repositories/messageRepository');
const userRepo = require('../repositories/userRepository');
const socketService = require('./socketService');
const notificationService = require('./notificationService');
const { paginate } = require('../utils/helpers');

const canMessage = async (sender, recipientId) => {
  if (sender.role === 'admin') return true;
  if (sender.role === 'attendee') {
    // attendees may only message exhibitors/admins — block attendee->attendee spam
    const recipient = await userRepo.findById(recipientId);
    return recipient && ['admin', 'exhibitor'].includes(recipient.role);
  }
  return true; // exhibitors may message anyone relevant (validated by UI context)
};

const sendMessage = async (sender, { recipientId, expoId, boothId, body }) => {
  if (!(await canMessage(sender, recipientId))) throw new AppError('You are not allowed to message this user', 403);
  const recipient = await userRepo.findById(recipientId);
  if (!recipient) throw new AppError('Recipient not found', 404);
  const msg = await messageRepo.create({
    sender: sender._id, recipient: recipientId, expo: expoId, booth: boothId, body,
  });
  socketService.emitToUser(recipientId.toString(), 'message', msg);
  const portal = { admin: 'admin', exhibitor: 'exhibitor', attendee: 'attendee' }[recipient.role] || 'attendee';
  await notificationService.create({
    user: recipientId, expo: expoId, type: 'message',
    title: `Message from ${sender.name}`, body: body.slice(0, 100), link: `/${portal}/messages`,
  });
  return msg;
};

const getConversation = async (userId, otherId, query = {}) => {
  const p = paginate(query.page, query.limit || 50);
  const messages = await messageRepo.listConversation(userId, otherId, p);
  await messageRepo.markRead(userId, otherId);
  return { items: messages.reverse(), page: p.page, limit: p.limit };
};

const getThreads = async (userId) => {
  const threads = await messageRepo.listThreads(userId);
  const ids = threads.map((t) => t._id);
  const users = await userRepo.list({ page: { skip: 0, limit: 10000 } });
  const map = new Map(users.map((u) => [u._id.toString(), u]));
  return threads.map((t) => ({ ...t, user: map.get(t._id.toString()) || null }));
};

module.exports = { sendMessage, getConversation, getThreads };
