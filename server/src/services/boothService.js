const AppError = require('../utils/AppError');
const boothRepo = require('../repositories/boothRepository');
const expoRepo = require('../repositories/expoRepository');
const activityRepo = require('../repositories/activityRepository');

const createHall = async (data, actorId) => {
  const expo = await expoRepo.findById(data.expo);
  if (!expo) throw new AppError('Expo not found', 404);
  const hall = await boothRepo.createHall(data);
  await activityRepo.log({ actor: actorId, action: 'hall.created', entity: 'Hall', entityId: hall._id });
  return hall;
};

const createBooth = async (data, actorId) => {
  const hall = await boothRepo.findHallById(data.hall);
  if (!hall) throw new AppError('Hall not found', 404);
  const dup = await boothRepo.findBoothInHall(data.hall, data.boothNumber);
  if (dup) throw new AppError(`Booth ${data.boothNumber} already exists in this hall`, 409);
  const booth = await boothRepo.createBooth({ ...data, expo: hall.expo });
  await activityRepo.log({ actor: actorId, action: 'booth.created', entity: 'Booth', entityId: booth._id, meta: { boothNumber: booth.boothNumber } });
  return booth;
};

const bulkCreateBooths = async (expoId, hallId, booths, actorId) => {
  const hall = await boothRepo.findHallById(hallId);
  if (!hall || hall.expo.toString() !== expoId) throw new AppError('Hall not found for this expo', 404);
  const results = { created: 0, skipped: 0, errors: [] };
  for (const b of booths) {
    const exists = await boothRepo.findBoothInHall(hallId, b.boothNumber);
    if (exists) { results.skipped++; continue; }
    await boothRepo.createBooth({ ...b, hall: hallId, expo: expoId });
    results.created++;
  }
  await activityRepo.log({ actor: actorId, action: 'booths.bulk_created', entity: 'Booth', meta: { expoId, hallId, ...results } });
  return results;
};

const updateBoothStatus = async (boothId, status, actorId) => {
  const booth = await boothRepo.findBoothById(boothId);
  if (!booth) throw new AppError('Booth not found', 404);
  if (status === 'available' && booth.status === 'occupied') {
    throw new AppError('Occupied booths must be released through application workflow', 400);
  }
  const updated = await boothRepo.updateBooth(boothId, { status });
  await activityRepo.log({ actor: actorId, action: 'booth.status_changed', entity: 'Booth', entityId: boothId, meta: { from: booth.status, to: status } });
  return updated;
};

const getFloorPlan = async (expoId) => {
  const halls = await boothRepo.listHalls(expoId);
  const plan = [];
  for (const hall of halls) {
    const booths = await boothRepo.listBooths({ expo: expoId, hall: hall._id, page: { skip: 0, limit: 1000 } });
    plan.push({ hall, booths });
  }
  return plan;
};

module.exports = { createHall, createBooth, bulkCreateBooths, updateBoothStatus, getFloorPlan };
