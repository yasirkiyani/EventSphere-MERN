const sessionService = require('../services/sessionService');
const sessionRepo = require('../repositories/sessionRepository');
const { asyncHandler, sendSuccess, paginate } = require('../utils/helpers');

exports.listSpeakers = asyncHandler(async (_req, res) => sendSuccess(res, await sessionService.listSpeakers()));
exports.createSpeaker = asyncHandler(async (req, res) => sendSuccess(res, await sessionService.createSpeaker(req.body), 'Speaker created', 201));

exports.listSessions = asyncHandler(async (req, res) => {
  const p = paginate(req.query.page, req.query.limit);
  const [items, total] = await Promise.all([
    sessionRepo.listSessions({ ...req.query, page: p, limit: p.limit }),
    sessionRepo.countSessions({ expo: req.query.expo, speaker: req.query.speaker, status: req.query.status }),
  ]);
  sendSuccess(res, { items, total, page: p.page, limit: p.limit, pages: Math.ceil(total / p.limit) });
});

exports.getSession = asyncHandler(async (req, res) => {
  const s = await sessionRepo.findSessionById(req.params.id);
  if (!s) return res.status(404).json({ success: false, message: 'Session not found' });
  sendSuccess(res, s);
});

exports.createSession = asyncHandler(async (req, res) => {
  sendSuccess(res, await sessionService.createSession(req.body, req.user._id), 'Session created', 201);
});

exports.updateSession = asyncHandler(async (req, res) => {
  sendSuccess(res, await sessionService.updateSession(req.params.id, req.body, req.user._id), 'Session updated');
});

exports.cancelSession = asyncHandler(async (req, res) => {
  sendSuccess(res, await sessionService.cancelSession(req.params.id, req.user._id), 'Session cancelled');
});

exports.deleteSession = asyncHandler(async (req, res) => {
  await sessionService.deleteSession(req.params.id, req.user._id);
  sendSuccess(res, null, 'Session deleted');
});

exports.bookmark = asyncHandler(async (req, res) => {
  await sessionService.bookmark(req.user._id, req.params.sessionId);
  sendSuccess(res, null, 'Bookmarked');
});

exports.unbookmark = asyncHandler(async (req, res) => {
  await sessionService.unbookmark(req.user._id, req.params.sessionId);
  sendSuccess(res, null, 'Bookmark removed');
});

exports.myBookmarks = asyncHandler(async (req, res) => {
  sendSuccess(res, await sessionService.listBookmarks(req.user._id));
});
