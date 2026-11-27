const registrationService = require('../services/registrationService');
const regRepo = require('../repositories/registrationRepository');
const { asyncHandler, sendSuccess, paginate } = require('../utils/helpers');

exports.register = asyncHandler(async (req, res) => {
  const reg = await registrationService.register(req.params.expoId, req.user._id, req.body);
  sendSuccess(res, reg, 'Registration successful', 201);
});

exports.myRegistrations = asyncHandler(async (req, res) => {
  const p = paginate(req.query.page, req.query.limit);
  sendSuccess(res, await registrationService.listMine(req.user._id, p));
});

exports.getTicket = asyncHandler(async (req, res) => {
  const data = await registrationService.getTicket(req.params.id, req.user._id);
  sendSuccess(res, data);
});

exports.listAll = asyncHandler(async (req, res) => {
  const p = paginate(req.query.page, req.query.limit);
  const [items, total] = await Promise.all([
    regRepo.list({ ...req.query, page: p, limit: p.limit }),
    regRepo.count({ expo: req.query.expo, status: req.query.status }),
  ]);
  sendSuccess(res, { items, total, page: p.page, limit: p.limit, pages: Math.ceil(total / p.limit) });
});

exports.update = asyncHandler(async (req, res) => {
  const reg = await regRepo.updateById(req.params.id, req.body);
  sendSuccess(res, reg, 'Registration updated');
});

exports.checkIn = asyncHandler(async (req, res) => {
  const result = await registrationService.checkIn(req.body.ticketNumber, req.user._id);
  sendSuccess(res, result, 'Checked in');
});

exports.exportCsv = asyncHandler(async (req, res) => {
  const csv = await registrationService.exportCsv(req.query.expo);
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="attendees.csv"');
  res.send(csv);
});
