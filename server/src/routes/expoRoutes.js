const express = require('express');
const expoCtrl = require('../controllers/expoController');
const v = require('../validators/expoValidator');
const { handleValidation } = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// Public browse
router.get('/', expoCtrl.list);
router.get('/:id', v.idParam || [], handleValidation, expoCtrl.getById);

// Admin/organizer management
router.post('/', protect, authorize('admin'), upload.single('banner'), v.createExpo, handleValidation, expoCtrl.create);
router.put('/:id', protect, authorize('admin'), upload.array('gallery', 5), v.updateExpo, handleValidation, expoCtrl.update);
router.delete('/:id', protect, authorize('admin'), expoCtrl.remove);
router.post('/:id/publish', protect, authorize('admin'), expoCtrl.publish);
router.post('/:id/announce', protect, authorize('admin'), v.announce, handleValidation, expoCtrl.announce);

module.exports = router;
