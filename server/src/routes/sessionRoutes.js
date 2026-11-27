const express = require('express');
const ctrl = require('../controllers/sessionController');
const v = require('../validators/sessionValidator');
const { handleValidation } = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/speakers', ctrl.listSpeakers);
router.get('/', ctrl.listSessions);
router.get('/:id', v.sessionId, handleValidation, ctrl.getSession);

// Admin schedule management
router.post('/speakers', protect, authorize('admin'), v.createSpeaker, handleValidation, ctrl.createSpeaker);
router.post('/', protect, authorize('admin'), v.createSession, handleValidation, ctrl.createSession);
router.put('/:id', protect, authorize('admin'), v.updateSession, handleValidation, ctrl.updateSession);
router.post('/:id/cancel', protect, authorize('admin'), v.sessionId, handleValidation, ctrl.cancelSession);
router.delete('/:id', protect, authorize('admin'), v.sessionId, handleValidation, ctrl.deleteSession);

// Attendee bookmarks
router.post('/:sessionId/bookmark', protect, authorize('attendee', 'admin'), v.sessionParam, handleValidation, ctrl.bookmark);
router.delete('/:sessionId/bookmark', protect, authorize('attendee', 'admin'), v.sessionParam, handleValidation, ctrl.unbookmark);
router.get('/me/bookmarks', protect, ctrl.myBookmarks);

module.exports = router;
