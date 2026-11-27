const exhibitorService = require('../services/exhibitorService');
const exhibitorRepo = require('../repositories/exhibitorRepository');
const boothRepo = require('../repositories/boothRepository');
const { asyncHandler, sendSuccess, paginate } = require('../utils/helpers');

// ---- Exhibitor self-service ----
exports.getMyProfile = asyncHandler(async (req, res) => {
  const profile = await exhibitorService.getOrCreateProfile(req.user._id);
  sendSuccess(res, profile);
});

exports.updateMyProfile = asyncHandler(async (req, res) => {
  const profile = await exhibitorService.updateProfile(req.user._id, req.body);
  sendSuccess(res, profile, 'Profile updated');
});

exports.apply = asyncHandler(async (req, res) => {
  const app = await exhibitorService.applyForExpo(req.user._id, req.body);
  sendSuccess(res, app, 'Application submitted', 201);
});

exports.myApplications = asyncHandler(async (req, res) => {
  const p = paginate(req.query.page, req.query.limit);
  const items = await exhibitorRepo.listApplications({ page: p, limit: p.limit });
  // filter to own applications
  const mine = items.filter((a) => (a.exhibitor._id || a.exhibitor).toString() === req.user._id.toString());
  sendSuccess(res, { items: mine, page: p.page, limit: p.limit });
});

exports.getApplication = asyncHandler(async (req, res) => {
  const app = await exhibitorRepo.findApplicationById(req.params.id);
  if (!app) return res.status(404).json({ success: false, message: 'Application not found' });
  const owner = (app.exhibitor._id || app.exhibitor).toString();
  if (req.user.role !== 'admin' && owner !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Forbidden' });
  }
  sendSuccess(res, app);
});

exports.reserveBooth = asyncHandler(async (req, res) => {
  const ids = (req.body.boothIds?.length ? req.body.boothIds : [req.body.boothId]).filter(Boolean);
  if (!ids.length) return res.status(400).json({ success: false, message: 'Select at least one booth' });
  const app = await exhibitorService.reserveBooths(req.user._id, req.params.id, ids);
  sendSuccess(res, app, ids.length > 1 ? `${ids.length} booths reserved` : 'Booth reserved');
});

exports.requestBoothChange = asyncHandler(async (req, res) => {
  const ids = (req.body.boothIds?.length ? req.body.boothIds : [req.body.boothId]).filter(Boolean);
  if (!ids.length) return res.status(400).json({ success: false, message: 'Select at least one booth' });
  const app = await exhibitorService.requestBoothChange(req.user._id, req.params.id, ids, req.body.note);
  sendSuccess(res, app, 'Booth change request sent to organizers');
});

exports.nearbyExhibitors = asyncHandler(async (req, res) => {
  const list = await exhibitorService.listNearbyExhibitors(req.params.expoId, req.params.boothId, req.user._id);
  sendSuccess(res, list);
});

// ---- Admin ----
exports.listApplications = asyncHandler(async (req, res) => {
  const p = paginate(req.query.page, req.query.limit);
  const [items, total] = await Promise.all([
    exhibitorRepo.listApplications({ ...req.query, page: p, limit: p.limit }),
    exhibitorRepo.countApplications({ expo: req.query.expo, status: req.query.status }),
  ]);
  sendSuccess(res, { items, total, page: p.page, limit: p.limit, pages: Math.ceil(total / p.limit) });
});

exports.reviewApplication = asyncHandler(async (req, res) => {
  const app = await exhibitorService.reviewApplication(req.params.id, req.body, req.user._id);
  sendSuccess(res, app, 'Application reviewed');
});

exports.reassignBooth = asyncHandler(async (req, res) => {
  const ids = (req.body.boothIds?.length ? req.body.boothIds : [req.body.boothId]).filter(Boolean);
  if (!ids.length) return res.status(400).json({ success: false, message: 'Select at least one booth' });
  const app = await exhibitorService.reassignBooths(req.params.id, ids, req.user._id, req.body.note);
  sendSuccess(res, app, ids.length > 1 ? `${ids.length} booths assigned` : 'Booth reassigned');
});

exports.listProfiles = asyncHandler(async (req, res) => {
  const p = paginate(req.query.page, req.query.limit);
  const [items, total] = await Promise.all([
    exhibitorRepo.listProfiles({ ...req.query, page: p, limit: p.limit }),
    exhibitorRepo.countProfiles({ category: req.query.category }),
  ]);
  sendSuccess(res, { items, total, page: p.page, limit: p.limit, pages: Math.ceil(total / p.limit) });
});

exports.getProfile = asyncHandler(async (req, res) => {
  const profile = await exhibitorRepo.findProfileById(req.params.id);
  if (!profile) return res.status(404).json({ success: false, message: 'Profile not found' });
  sendSuccess(res, profile);
});

exports.listAvailableBooths = asyncHandler(async (req, res) => {
  const p = paginate(req.query.page, req.query.limit);
  const [items, total] = await Promise.all([
    boothRepo.listBooths({ expo: req.query.expo, status: req.query.status || 'available', page: p, limit: p.limit }),
    boothRepo.countBooths({ expo: req.query.expo, status: req.query.status || 'available' }),
  ]);
  sendSuccess(res, { items, total, page: p.page, limit: p.limit });
});
