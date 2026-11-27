const expoService = require('../services/expoService');
const expoRepo = require('../repositories/expoRepository');
const { asyncHandler, sendSuccess, paginate } = require('../utils/helpers');

exports.list = asyncHandler(async (req, res) => {
  const p = paginate(req.query.page, req.query.limit);
  const result = await expoRepo.list({ ...req.query, ...p });
  sendSuccess(res, result);
});

exports.getById = asyncHandler(async (req, res) => {
  const expo = await expoRepo.findById(req.params.id);
  if (!expo) return res.status(404).json({ success: false, message: 'Expo not found' });
  sendSuccess(res, expo);
});

exports.create = asyncHandler(async (req, res) => {
  const expo = await expoService.createExpo(req.body, req.user._id);
  sendSuccess(res, expo, 'Expo created', 201);
});

exports.update = asyncHandler(async (req, res) => {
  const expo = await expoService.updateExpo(req.params.id, req.body);
  sendSuccess(res, expo, 'Expo updated');
});

exports.remove = asyncHandler(async (req, res) => {
  await expoService.deleteExpo(req.params.id, req.user._id);
  sendSuccess(res, null, 'Expo deleted');
});

exports.publish = asyncHandler(async (req, res) => {
  const expo = await expoService.publishExpo(req.params.id, req.user._id);
  sendSuccess(res, expo, 'Expo published');
});

exports.announce = asyncHandler(async (req, res) => {
  await expoService.announce(req.params.id, req.body, req.user);
  sendSuccess(res, null, 'Announcement sent');
});
