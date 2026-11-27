const AppError = require('../utils/AppError');
const expoRepo = require('../repositories/expoRepository');
const activityRepo = require('../repositories/activityRepository');
const notificationService = require('./notificationService');

const slugify = (title) =>
  title.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/[\s_]+/g, '-').replace(/-+/g, '-');

const createExpo = async (data, organizerId) => {
  const slug = `${slugify(data.title)}-${Date.now().toString(36)}`;
  const expo = await expoRepo.create({ ...data, slug, organizer: organizerId });
  await activityRepo.log({ actor: organizerId, action: 'expo.created', entity: 'Expo', entityId: expo._id, meta: { title: expo.title } });
  return expo;
};

const updateExpo = async (id, data) => {
  const expo = await expoRepo.findById(id);
  if (!expo) throw new AppError('Expo not found', 404);
  return expoRepo.updateById(id, data);
};

const deleteExpo = async (id, actorId) => {
  const expo = await expoRepo.findById(id);
  if (!expo) throw new AppError('Expo not found', 404);
  await expoRepo.deleteById(id);
  await activityRepo.log({ actor: actorId, action: 'expo.deleted', entity: 'Expo', entityId: id, meta: { title: expo.title } });
};

const publishExpo = async (id, actorId) => {
  const expo = await expoRepo.updateById(id, { status: 'published' });
  await activityRepo.log({ actor: actorId, action: 'expo.published', entity: 'Expo', entityId: id });
  return expo;
};

const announce = async (expoId, { title, body }, actor) => {
  const expo = await expoRepo.findById(expoId);
  if (!expo) throw new AppError('Expo not found', 404);
  const userRepo = require('../repositories/userRepository');
  const attendees = await userRepo.list({ role: 'attendee', page: { skip: 0, limit: 10000 }, limit: undefined });
  const ids = attendees.map((u) => u._id);
  await notificationService.notifyMany(ids, {
    expo: expoId, type: 'announcement', title, body, link: `/expos/${expoId}`,
  });
};

module.exports = { createExpo, updateExpo, deleteExpo, publishExpo, announce, slugify };
