const express = require('express');
const ctrl = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('admin'));
router.get('/overview', ctrl.overview);
router.get('/registration-chart', ctrl.registrationChart);
router.get('/expo-performance', ctrl.expoPerformance);
router.get('/popular-sessions', ctrl.popularSessions);
router.get('/booth-occupancy', ctrl.boothOccupancy);
router.get('/attendee-report', ctrl.attendeeReport);
router.get('/attendance', ctrl.attendance);
router.get('/reports/:type.csv', ctrl.reportCsv);
router.get('/activity', ctrl.recentActivity);

module.exports = router;
