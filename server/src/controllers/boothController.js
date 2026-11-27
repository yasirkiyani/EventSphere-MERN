const boothService = require('../services/boothService');
const boothRepo = require('../repositories/boothRepository');
const { asyncHandler, sendSuccess, paginate } = require('../utils/helpers');

exports.listHalls = asyncHandler(async (req, res) => {
  sendSuccess(res, await boothRepo.listHalls(req.query.expo));
});

exports.createHall = asyncHandler(async (req, res) => {
  const hall = await boothService.createHall(req.body, req.user._id);
  sendSuccess(res, hall, 'Hall created', 201);
});

exports.listBooths = asyncHandler(async (req, res) => {
  const p = paginate(req.query.page, req.query.limit);
  const [items, total] = await Promise.all([
    boothRepo.listBooths({ ...req.query, page: p, limit: p.limit }),
    boothRepo.countBooths({ expo: req.query.expo, hall: req.query.hall, status: req.query.status }),
  ]);
  sendSuccess(res, { items, total, page: p.page, limit: p.limit, pages: Math.ceil(total / p.limit) });
});

exports.createBooth = asyncHandler(async (req, res) => {
  const booth = await boothService.createBooth(req.body, req.user._id);
  sendSuccess(res, booth, 'Booth created', 201);
});

exports.bulkCreateBooths = asyncHandler(async (req, res) => {
  const result = await boothService.bulkCreateBooths(req.params.expoId, req.params.hallId, req.body.booths, req.user._id);
  sendSuccess(res, result, 'Bulk booth creation complete');
});

exports.updateBooth = asyncHandler(async (req, res) => {
  const booth = await boothRepo.updateBooth(req.params.id, req.body);
  sendSuccess(res, booth, 'Booth updated');
});

exports.updateBoothStatus = asyncHandler(async (req, res) => {
  const booth = await boothService.updateBoothStatus(req.params.id, req.body.status, req.user._id);
  sendSuccess(res, booth, 'Booth status updated');
});

exports.floorPlan = asyncHandler(async (req, res) => {
  sendSuccess(res, await boothService.getFloorPlan(req.params.expoId));
});
