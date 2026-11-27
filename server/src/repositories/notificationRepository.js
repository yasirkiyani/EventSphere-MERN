const Notification = require('../models/Notification');

module.exports = {
  create: (data) => Notification.create(data),
  createMany: (arr) => Notification.insertMany(arr),
  findByUser: (userId, { unreadOnly, page, limit }) => {
    const filter = { user: userId };
    if (unreadOnly) filter.read = false;
    return Notification.find(filter).skip(page.skip).limit(page.limit).sort('-createdAt');
  },
  unreadCount: (userId) => Notification.countDocuments({ user: userId, read: false }),
  markRead: (id, userId) => Notification.findOneAndUpdate({ _id: id, user: userId }, { $set: { read: true } }, { new: true }),
  markAllRead: (userId) => Notification.updateMany({ user: userId, read: false }, { $set: { read: true } }),
};
