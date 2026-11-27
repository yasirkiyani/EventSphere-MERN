const socketService = require('./socketService');
const notificationRepo = require('../repositories/notificationRepository');

const create = async (data) => {
  const notif = await notificationRepo.create(data);
  socketService.emitToUser(data.user.toString(), 'notification', notif);
  return notif;
};

const notifyMany = async (userIds, data) => {
  const docs = await notificationRepo.createMany(userIds.map((user) => ({ ...data, user })));
  docs.forEach((n) => socketService.emitToUser(n.user.toString(), 'notification', n));
  return docs;
};

module.exports = { create, notifyMany };
