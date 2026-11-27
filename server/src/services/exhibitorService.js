const AppError = require('../utils/AppError');
const exhibitorRepo = require('../repositories/exhibitorRepository');
const expoRepo = require('../repositories/expoRepository');
const boothRepo = require('../repositories/boothRepository');
const userRepo = require('../repositories/userRepository');
const activityRepo = require('../repositories/activityRepository');
const notificationService = require('./notificationService');
const mongoose = require('mongoose');

const getOrCreateProfile = async (userId) => {
  let profile = await exhibitorRepo.findProfileByUser(userId);
  if (!profile) {
    const user = await userRepo.findById(userId);
    profile = await exhibitorRepo.createProfile({ user: userId, companyName: `${user.name}'s Company` });
  }
  return profile;
};

const updateProfile = async (userId, data) => {
  const profile = await getOrCreateProfile(userId);
  const allowed = {};
  ['companyName', 'description', 'category', 'website', 'email', 'phone', 'address', 'products', 'documents', 'logo'].forEach((k) => {
    if (data[k] !== undefined) allowed[k] = data[k];
  });
  return exhibitorRepo.updateProfile(profile._id, allowed);
};

const applyForExpo = async (userId, { expoId, pitch }) => {
  const expo = await expoRepo.findById(expoId);
  if (!expo || expo.status !== 'published') throw new AppError('Expo is not open for applications', 400);
  const existing = await exhibitorRepo.findApplication(expoId, userId);
  if (existing) throw new AppError('You have already applied to this expo', 409);
  const profile = await getOrCreateProfile(userId);
  const application = await exhibitorRepo.createApplication({
    expo: expoId, exhibitor: userId, profile: profile._id,
    companyName: profile.companyName, category: profile.category, pitch,
    documents: profile.documents,
  });
  await activityRepo.log({ actor: userId, action: 'application.submitted', entity: 'ExhibitorApplication', entityId: application._id, meta: { expo: expoId } });
  // notify admins
  const admins = await userRepo.list({ role: 'admin', page: { skip: 0, limit: 100 } });
  await notificationService.notifyMany(admins.map((a) => a._id), {
    expo: expoId, type: 'application', title: 'New exhibitor application',
    body: `${profile.companyName} applied to ${expo.title}`, link: `/admin/applications`,
  });
  return application;
};

const reviewApplication = async (applicationId, { action, boothId, reason, notes }, adminId) => {
  const application = await exhibitorRepo.findApplicationById(applicationId);
  if (!application) throw new AppError('Application not found', 404);
  if (!['approved', 'rejected', 'under_review'].includes(action)) throw new AppError('Invalid action', 400);

  const status = action === 'approved' ? 'approved' : action === 'rejected' ? 'rejected' : 'under_review';
  // Booths to occupy on approval: explicit choice wins, otherwise all booths reserved by this application.
  const currentBoothIds = appBoothIds(application);
  const targetIds = boothId ? [boothId.toString()] : currentBoothIds;

  const session = await mongoose.startSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      updated = await exhibitorRepo.updateApplication(applicationId, {
        status, rejectionReason: reason, adminNotes: notes,
        reviewedBy: adminId, reviewedAt: new Date(),
        booth: targetIds[0] || undefined, booths: targetIds.length ? targetIds : undefined,
        $push: { history: { action: `application.${action}`, by: adminId, note: notes || reason } },
      });
      if (action === 'approved' && targetIds.length) {
        for (const targetId of targetIds) {
          const booth = await boothRepo.findBoothById(targetId);
          if (!booth) throw new AppError('Booth not found', 404);
          const boothAppRef = booth.application?._id || booth.application || null;
          const reservedByThisApp = boothAppRef && boothAppRef.toString() === applicationId;
          if (booth.status !== 'available' && !(booth.status === 'reserved' && reservedByThisApp)) {
            throw new AppError(`Booth ${booth.boothNumber} is not available`, 409);
          }
          await boothRepo.updateBooth(targetId, { status: 'occupied', assignedTo: application.exhibitor._id || application.exhibitor, application: applicationId });
        }
      } else if (action === 'rejected') {
        for (const oldId of currentBoothIds) {
          await boothRepo.updateBooth(oldId, { status: 'available', assignedTo: null, application: null });
        }
      }
    });
  } finally {
    await session.endSession();
  }

  await notificationService.create({
    user: application.exhibitor._id || application.exhibitor, expo: application.expo._id || application.expo,
    type: 'application', title: `Application ${status}`,
    body: `${application.companyName}: your application for ${application.expo.title} was ${status}.`,
    link: `/exhibitor/applications`,
  });
  await activityRepo.log({ actor: adminId, action: `application.${action}`, entity: 'ExhibitorApplication', entityId: applicationId });
  return updated;
};

// All booths currently held by an application (primary booth + booths array)
const appBoothIds = (application) => {
  const ids = new Set();
  const primary = application.booth?._id || application.booth || null;
  if (primary) ids.add(primary.toString());
  (application.booths || []).forEach((b) => ids.add((b._id || b).toString()));
  return [...ids];
};

// Validate a list of booth ids for an expo: same expo + reservable status
const validateBoothSelection = async (rawIds, expoId, applicationId, { allowOccupiedBySelf = false } = {}) => {
  const boothIds = [...new Set(rawIds.map(String))];
  const booths = [];
  for (const id of boothIds) {
    const booth = await boothRepo.findBoothById(id);
    if (!booth) throw new AppError(`Booth ${id} not found`, 404);
    if (booth.expo.toString() !== expoId.toString()) throw new AppError(`Booth ${booth.boothNumber} does not belong to this expo`, 400);
    const boothApp = booth.application?._id || booth.application || null;
    const reservedByThisApp = boothApp && boothApp.toString() === applicationId;
    const okStatuses = allowOccupiedBySelf ? ['available', 'reserved', 'pending', 'occupied'] : ['available', 'reserved'];
    if (!okStatuses.includes(booth.status)) throw new AppError(`Booth ${booth.boothNumber} is not available`, 409);
    if (['reserved', 'pending', 'occupied'].includes(booth.status) && boothApp && !reservedByThisApp) {
      throw new AppError(`Booth ${booth.boothNumber} is reserved by another exhibitor`, 409);
    }
    booths.push(booth);
  }
  return booths;
};

const reserveBooths = async (userId, applicationId, rawIds) => {
  const boothIds = [...new Set(rawIds.map(String))];
  const application = await exhibitorRepo.findApplicationById(applicationId);
  if (!application) throw new AppError('Application not found', 404);
  const owner = (application.exhibitor._id || application.exhibitor).toString();
  if (owner !== userId.toString()) throw new AppError('Forbidden', 403);
  if (application.status === 'approved') {
    throw new AppError('Your application is already approved — use "Request Booth Change" to modify booths', 400);
  }
  const expoId = application.expo._id || application.expo;
  const booths = await validateBoothSelection(boothIds, expoId, applicationId);

  const newIds = new Set(boothIds.map(String));
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      // release previously reserved booths not in the new selection
      for (const oldId of appBoothIds(application)) {
        if (!newIds.has(oldId)) {
          await boothRepo.updateBooth(oldId, { status: 'available', assignedTo: null, application: null });
        }
      }
      for (const booth of booths) {
        await boothRepo.updateBooth(booth._id, { status: 'reserved', assignedTo: userId, application: applicationId });
      }
      await exhibitorRepo.updateApplication(applicationId, {
        booth: boothIds[0], booths: boothIds,
        $push: { history: { action: 'booth.reserved', by: userId, note: `${boothIds.length} booth(s)` } },
      });
    });
  } finally {
    await session.endSession();
  }

  const admins = await userRepo.list({ role: 'admin', page: { skip: 0, limit: 100 } });
  const list = booths.map((b) => `${b.boothNumber} (${b.hall?.name || 'hall'})`).join(', ');
  await notificationService.notifyMany(admins.map((a) => a._id), {
    expo: expoId, type: 'booth',
    title: boothIds.length > 1 ? `${boothIds.length} booths reserved` : 'Booth reserved',
    body: `${application.companyName} reserved ${boothIds.length > 1 ? 'booths' : 'booth'} ${list} for ${application.expo.title}.`,
    link: `/admin/booths`,
  });
  return exhibitorRepo.findApplicationById(applicationId);
};

const requestBoothChange = async (userId, applicationId, rawIds, note) => {
  const boothIds = [...new Set(rawIds.map(String))];
  const application = await exhibitorRepo.findApplicationById(applicationId);
  if (!application) throw new AppError('Application not found', 404);
  const owner = (application.exhibitor._id || application.exhibitor).toString();
  if (owner !== userId.toString()) throw new AppError('Forbidden', 403);
  if (application.status !== 'approved') throw new AppError('Booth change can only be requested for approved applications', 400);
  const expoId = application.expo._id || application.expo;
  const currentIds = new Set(appBoothIds(application));
  const newIds = boothIds.map(String).filter((id) => !currentIds.has(id));
  if (newIds.length === 0) throw new AppError('Selected booths are already assigned to you', 400);
  const booths = await validateBoothSelection(boothIds, expoId, applicationId, { allowOccupiedBySelf: true });

  const updated = await exhibitorRepo.updateApplication(applicationId, {
    boothChangeRequest: {
      booth: boothIds[0], booths: boothIds, status: 'pending', note, requestedAt: new Date(),
    },
    $push: { history: { action: 'booth.change_requested', by: userId, note: `${boothIds.length} booth(s): ${note || ''}` } },
  });
  const admins = await userRepo.list({ role: 'admin', page: { skip: 0, limit: 100 } });
  const list = booths.map((b) => b.boothNumber).join(', ');
  await notificationService.notifyMany(admins.map((a) => a._id), {
    expo: expoId, type: 'booth',
    title: boothIds.length > 1 ? 'Multi-booth change requested' : 'Booth change requested',
    body: `${application.companyName} requests ${boothIds.length} booth(s) [${list}] for ${application.expo.title}.`,
    link: '/admin/applications',
  });
  return updated;
};

// Admin: directly assign booths (also used to approve a change request)
const reassignBooths = async (applicationId, rawIds, adminId, note) => {
  const boothIds = [...new Set(rawIds.map(String))];
  const application = await exhibitorRepo.findApplicationById(applicationId);
  if (!application) throw new AppError('Application not found', 404);
  const expoId = application.expo._id || application.expo;
  const booths = await validateBoothSelection(boothIds, expoId, applicationId, { allowOccupiedBySelf: true });
  const newIds = new Set(boothIds.map(String));
  const oldIds = appBoothIds(application).filter((id) => !newIds.has(id));

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      for (const oldId of oldIds) {
        await boothRepo.updateBooth(oldId, { status: 'available', assignedTo: null, application: null });
      }
      for (const booth of booths) {
        await boothRepo.updateBooth(booth._id, {
          status: 'occupied', assignedTo: application.exhibitor._id || application.exhibitor, application: applicationId,
        });
      }
      const update = {
        booth: boothIds[0], booths: boothIds,
        $push: { history: { action: 'booth.reassigned', by: adminId, note: `${boothIds.length} booth(s): ${note || ''}` } },
      };
      if (application.boothChangeRequest?.status === 'pending') update['boothChangeRequest.status'] = 'approved';
      await exhibitorRepo.updateApplication(applicationId, update);
    });
  } finally {
    await session.endSession();
  }

  const list = booths.map((b) => `${b.boothNumber} (${b.hall?.name || 'hall'})`).join(', ');
  await notificationService.create({
    user: application.exhibitor._id || application.exhibitor, expo: expoId, type: 'booth',
    title: 'Booth assignment updated',
    body: `Your booths for ${application.expo.title} were updated: ${list}.`,
    link: '/exhibitor/booths',
  });
  await activityRepo.log({ actor: adminId, action: 'booth.reassigned', entity: 'ExhibitorApplication', entityId: applicationId, meta: { booths: boothIds } });
  return exhibitorRepo.findApplicationById(applicationId);
};

const listNearbyExhibitors = async (expoId, boothId, userId) => {
  const myBooth = await boothRepo.findBoothById(boothId);
  if (!myBooth) throw new AppError('Booth not found', 404);
  const all = await boothRepo.listBooths({ expo: expoId, page: { skip: 0, limit: 500 } });
  // neighbors = booths in same hall
  return all.filter((b) => b.hall._id.toString() === myBooth.hall._id.toString() && b._id.toString() !== boothId && b.assignedTo)
    .map((b) => ({ booth: b.boothNumber, hall: b.hall.name, exhibitorId: b.assignedTo._id, companyName: b.assignedTo.name }));
};

module.exports = { getOrCreateProfile, updateProfile, applyForExpo, reviewApplication, reserveBooths, requestBoothChange, reassignBooths, listNearbyExhibitors };
