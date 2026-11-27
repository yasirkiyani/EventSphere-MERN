const express = require('express');
const ctrl = require('../controllers/registrationController');
const v = require('../validators/registrationValidator');
const { handleValidation } = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Attendee
router.post('/expos/:expoId/register', protect, authorize('attendee'), v.register, handleValidation, ctrl.register);
router.get('/me', protect, ctrl.myRegistrations);
router.get('/:id/ticket', protect, v.registrationId, handleValidation, ctrl.getTicket);

// Admin
router.get('/', protect, authorize('admin'), ctrl.listAll);
router.put('/:id', protect, authorize('admin'), ctrl.update);
router.post('/check-in', protect, authorize('admin'), v.checkIn, handleValidation, ctrl.checkIn);
router.get('/export', protect, authorize('admin'), ctrl.exportCsv);

module.exports = router;
