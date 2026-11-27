const express = require('express');
const ctrl = require('../controllers/exhibitorController');
const v = require('../validators/exhibitorValidator');
const { handleValidation } = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// Exhibitor self-service
router.get('/me/profile', protect, authorize('exhibitor', 'admin'), ctrl.getMyProfile);
router.put('/me/profile', protect, authorize('exhibitor', 'admin'), upload.single('logo'), v.updateProfile, handleValidation, ctrl.updateMyProfile);
router.post('/apply', protect, authorize('exhibitor'), v.apply, handleValidation, ctrl.apply);
router.get('/me/applications', protect, authorize('exhibitor', 'admin'), ctrl.myApplications);
router.post('/applications/:id/booth', protect, authorize('exhibitor'), v.reserveBooth, handleValidation, ctrl.reserveBooth);
router.post('/applications/:id/booth-change-request', protect, authorize('exhibitor'), v.boothChangeRequest, handleValidation, ctrl.requestBoothChange);
router.get('/expos/:expoId/booths/:boothId/neighbors', protect, authorize('exhibitor', 'admin'), v.expoBoothParams, handleValidation, ctrl.nearbyExhibitors);

// Shared read (exhibitor can view own app; admin all)
router.get('/applications/:id', protect, ctrl.getApplication);

// Public directory of exhibitor profiles
router.get('/profiles', ctrl.listProfiles);
router.get('/profiles/:id', v.profileId, handleValidation, ctrl.getProfile);

// Admin management
router.get('/admin/applications', protect, authorize('admin'), ctrl.listApplications);
router.post('/admin/applications/:id/review', protect, authorize('admin'), v.review, handleValidation, ctrl.reviewApplication);
router.post('/admin/applications/:id/reassign-booth', protect, authorize('admin'), v.reassignBooth, handleValidation, ctrl.reassignBooth);
router.get('/admin/available-booths', protect, authorize('admin', 'exhibitor'), ctrl.listAvailableBooths);

module.exports = router;
