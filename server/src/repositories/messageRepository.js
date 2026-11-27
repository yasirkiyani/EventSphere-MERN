const Message = require('../models/Message');

module.exports = {
  create: (data) => Message.create(data),
  listConversation: (userId, otherId, page, limit) =>
    Message.find({
      $or: [
        { sender: userId, recipient: otherId },
        { sender: otherId, recipient: userId },
      ],
    }).sort('-createdAt').skip(page.skip).limit(page.limit),
  listThreads: (userId) =>
    Message.aggregate([
      { $match: { $or: [{ sender: userId }, { recipient: userId }] } },
      { $sort: { createdAt: -1 } },
      { $group: { _id: { $cond: [{ $eq: ['$sender', userId] }, '$recipient', '$sender'] }, lastMessage: { $first: '$body' }, lastAt: { $first: '$createdAt' }, unread: { $sum: { $cond: [{ $and: [{ $eq: ['$recipient', userId] }, { $eq: ['$read', false] }] }, 1, 0] } } } },
      { $sort: { lastAt: -1 } },
    ]),
  markRead: (userId, otherId) =>
    Message.updateMany({ sender: otherId, recipient: userId, read: false }, { $set: { read: true, readAt: new Date() } }),
};
