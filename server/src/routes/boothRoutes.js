const express = require('express');
const ctrl = require('../controllers/boothController');
const v = require('../validators/boothValidator');
const { handleValidation } = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/halls', ctrl.listHalls);
router.get('/', ctrl.listBooths);
router.get('/expo/:expoId/floor-plan', ctrl.floorPlan);

router.post('/halls', protect, authorize('admin'), v.createHall, handleValidation, ctrl.createHall);
router.post('/', protect, authorize('admin'), v.createBooth, handleValidation, ctrl.createBooth);
router.post('/expo/:expoId/hall/:hallId/bulk', protect, authorize('admin'), v.bulkBooths, handleValidation, ctrl.bulkCreateBooths);
router.put('/:id', protect, authorize('admin'), ctrl.updateBooth);
router.patch('/:id/status', protect, authorize('admin'), v.updateBoothStatus, handleValidation, ctrl.updateBoothStatus);

module.exports = router;
