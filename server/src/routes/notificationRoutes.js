const express = require('express');
const ctrl = require('../controllers/messageController');
const { handleValidation } = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const v = require('../validators/messageValidator');

const router = express.Router();

router.use(protect);
router.get('/', ctrl.notifications);
router.patch('/read-all', ctrl.markAllNotificationsRead);
router.patch('/:id/read', v.notificationId, handleValidation, ctrl.markNotificationRead);

module.exports = router;
