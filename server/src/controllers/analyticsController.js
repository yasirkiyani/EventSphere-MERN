const analyticsService = require('../services/analyticsService');
const activityRepo = require('../repositories/activityRepository');
const { asyncHandler, sendSuccess } = require('../utils/helpers');

exports.overview = asyncHandler(async (_req, res) => {
  sendSuccess(res, await analyticsService.overview());
});

exports.registrationChart = asyncHandler(async (req, res) => {
  sendSuccess(res, await analyticsService.registrationChart(req.query.days || 30));
});

exports.expoPerformance = asyncHandler(async (_req, res) => {
  sendSuccess(res, await analyticsService.expoPerformance());
});

exports.popularSessions = asyncHandler(async (req, res) => {
  sendSuccess(res, await analyticsService.popularSessions(req.query.expo));
});

exports.boothOccupancy = asyncHandler(async (req, res) => {
  sendSuccess(res, await analyticsService.boothOccupancy(req.query.expo));
});

exports.attendeeReport = asyncHandler(async (req, res) => {
  sendSuccess(res, await analyticsService.attendeeReport(req.query.expo));
});

exports.attendance = asyncHandler(async (req, res) => {
  sendSuccess(res, await analyticsService.attendance(req.query.expo));
});

exports.reportCsv = asyncHandler(async (req, res) => {
  const csv = await analyticsService.reportCsv(req.params.type, req.query.expo);
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${req.params.type}-report.csv"`);
  res.send(csv);
});

exports.recentActivity = asyncHandler(async (_req, res) => {
  sendSuccess(res, await activityRepo.recent(20));
});
