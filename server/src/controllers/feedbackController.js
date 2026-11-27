const feedbackService = require('../services/feedbackService');
const feedbackRepo = require('../repositories/feedbackRepository');
const { asyncHandler, sendSuccess } = require('../utils/helpers');

exports.submit = asyncHandler(async (req, res) => {
  const data = { ...req.body, user: req.user?._id, expo: req.body.expoId };
  delete data.expoId;
  sendSuccess(res, await feedbackService.submit(data), 'Feedback submitted', 201);
});

exports.list = asyncHandler(async (req, res) => {
  sendSuccess(res, await feedbackRepo.list(req.query));
});

exports.mine = asyncHandler(async (req, res) => {
  sendSuccess(res, await feedbackRepo.listMine(req.user._id));
});

exports.respond = asyncHandler(async (req, res) => {
  sendSuccess(res, await feedbackService.respond(req.params.id, req.body, req.user._id), 'Response sent');
});
