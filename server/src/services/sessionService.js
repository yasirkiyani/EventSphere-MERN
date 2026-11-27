const AppError = require('../utils/AppError');
const sessionRepo = require('../repositories/sessionRepository');
const expoRepo = require('../repositories/expoRepository');
const activityRepo = require('../repositories/activityRepository');
const socketService = require('./socketService');

const createSpeaker = (data) => sessionRepo.createSpeaker(data);
const listSpeakers = () => sessionRepo.listSpeakers();

const createSession = async (data, actorId) => {
  const conflicts = await sessionRepo.findConflicts({
    expo: data.expo, speaker: data.speaker, room: data.room,
    startTime: new Date(data.startTime), endTime: new Date(data.endTime),
  });
  if (conflicts.length) throw new AppError('Schedule conflict: speaker or room is already booked in this slot', 409);
  const session = await sessionRepo.createSession(data);
  await activityRepo.log({ actor: actorId, action: 'session.created', entity: 'Session', entityId: session._id });
  return session;
};

const updateSession = async (id, data, actorId) => {
  const existing = await sessionRepo.findSessionById(id);
  if (!existing) throw new AppError('Session not found', 404);
  const startTime = data.startTime ? new Date(data.startTime) : existing.startTime;
  const endTime = data.endTime ? new Date(data.endTime) : existing.endTime;
  const conflicts = await sessionRepo.findConflicts({
    expo: existing.expo._id || existing.expo, speaker: data.speaker || existing.speaker?._id || existing.speaker,
    room: data.room || existing.room, startTime, endTime, excludeId: id,
  });
  if (conflicts.length) throw new AppError('Schedule conflict detected', 409);
  const updated = await sessionRepo.updateSession(id, data);
  if (data.status === 'cancelled') {
    const expoId = (existing.expo._id || existing.expo)?.toString();
    if (expoId) socketService.emitToExpo(expoId, 'session.cancelled', { sessionId: id });
  }
  await activityRepo.log({ actor: actorId, action: 'session.updated', entity: 'Session', entityId: id });
  return updated;
};

const cancelSession = (id, actorId) => updateSession(id, { status: 'cancelled' }, actorId);
const deleteSession = async (id, actorId) => {
  await sessionRepo.deleteSession(id);
  await activityRepo.log({ actor: actorId, action: 'session.deleted', entity: 'Session', entityId: id });
};

const bookmark = (userId, sessionId) => sessionRepo.addBookmark(userId, sessionId);
const unbookmark = (userId, sessionId) => sessionRepo.removeBookmark(userId, sessionId);
const listBookmarks = (userId) => sessionRepo.listBookmarks(userId);

module.exports = { createSpeaker, listSpeakers, createSession, updateSession, cancelSession, deleteSession, bookmark, unbookmark, listBookmarks };
