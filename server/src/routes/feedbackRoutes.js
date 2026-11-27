const express = require('express');
const ctrl = require('../controllers/feedbackController');
const v = require('../validators/feedbackValidator');
const { handleValidation } = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Authenticated users can submit; admins manage
router.post('/', protect, v.submit, handleValidation, ctrl.submit);
router.get('/me', protect, ctrl.mine);
router.get('/', protect, authorize('admin'), ctrl.list);
router.post('/:id/respond', protect, authorize('admin'), v.respond, handleValidation, ctrl.respond);

module.exports = router;
