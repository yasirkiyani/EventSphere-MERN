const { Session, Speaker } = require('../models/Session');
const SessionBookmark = require('../models/SessionBookmark');

module.exports = {
  createSpeaker: (data) => Speaker.create(data),
  listSpeakers: () => Speaker.find().sort('name'),

  createSession: (data) => Session.create(data),
  findSessionById: (id) => Session.findById(id).populate(['speaker', 'expo']),
  updateSession: (id, data) => Session.findByIdAndUpdate(id, data, { new: true, runValidators: true }),
  deleteSession: (id) => Session.findByIdAndDelete(id),
  listSessions: ({ expo, speaker, status, upcoming, page, limit }) => {
    const filter = {};
    if (expo) filter.expo = expo;
    if (speaker) filter.speaker = speaker;
    if (status) filter.status = status;
    if (upcoming) filter.startTime = { $gte: new Date() };
    return Session.find(filter).populate('speaker', 'name title organization').populate('expo', 'title')
      .skip(page.skip).limit(page.limit).sort('startTime');
  },
  countSessions: (filter = {}) => Session.countDocuments(filter),
  // conflict check: same speaker overlapping, or same expo+room overlapping
  findConflicts: ({ expo, speaker, room, startTime, endTime, excludeId = null }) => {
    const range = { startTime: { $lt: endTime }, endTime: { $gt: startTime }, status: { $ne: 'cancelled' } };
    const or = [];
    if (speaker) or.push({ speaker, ...range });
    if (room) or.push({ expo, room, ...range });
    const filter = { $or: or };
    if (excludeId) filter._id = { $ne: excludeId };
    return Session.find(filter);
  },

  addBookmark: (userId, sessionId) => SessionBookmark.findOneAndUpdate({ user: userId, session: sessionId }, { $setOnInsert: { user: userId, session: sessionId } }, { upsert: true, new: true }),
  removeBookmark: (userId, sessionId) => SessionBookmark.findOneAndDelete({ user: userId, session: sessionId }),
  listBookmarks: (userId) => SessionBookmark.find({ user: userId }).populate({ path: 'session', populate: { path: 'speaker', select: 'name' } }).populate('session.expo', 'title startDate'),
};
