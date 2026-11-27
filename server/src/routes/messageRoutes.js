const express = require('express');
const ctrl = require('../controllers/messageController');
const v = require('../validators/messageValidator');
const { handleValidation } = require('../middleware/validate');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.post('/', v.sendMessage, handleValidation, ctrl.send);
router.get('/threads', ctrl.threads);
router.get('/conversations/:userId', v.userIdParam, handleValidation, ctrl.conversation);

module.exports = router;
