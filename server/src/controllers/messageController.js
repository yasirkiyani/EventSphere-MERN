const messageService = require('../services/messageService');
const notificationRepo = require('../repositories/notificationRepository');
const { asyncHandler, sendSuccess, paginate } = require('../utils/helpers');

exports.send = asyncHandler(async (req, res) => {
  const msg = await messageService.sendMessage(req.user, req.body);
  sendSuccess(res, msg, 'Message sent', 201);
});

exports.conversation = asyncHandler(async (req, res) => {
  sendSuccess(res, await messageService.getConversation(req.user._id, req.params.userId, req.query));
});

exports.threads = asyncHandler(async (req, res) => {
  sendSuccess(res, await messageService.getThreads(req.user._id));
});

exports.notifications = asyncHandler(async (req, res) => {
  const p = paginate(req.query.page, req.query.limit);
  const [items, unread] = await Promise.all([
    notificationRepo.findByUser(req.user._id, { unreadOnly: req.query.unread === 'true', page: p, limit: p.limit }),
    notificationRepo.unreadCount(req.user._id),
  ]);
  sendSuccess(res, { items, unread, page: p.page, limit: p.limit });
});

exports.markNotificationRead = asyncHandler(async (req, res) => {
  const n = await notificationRepo.markRead(req.params.id, req.user._id);
  if (!n) return res.status(404).json({ success: false, message: 'Notification not found' });
  sendSuccess(res, n);
});

exports.markAllNotificationsRead = asyncHandler(async (req, res) => {
  await notificationRepo.markAllRead(req.user._id);
  sendSuccess(res, null, 'All notifications marked read');
});
