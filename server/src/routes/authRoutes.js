const express = require('express');
const authCtrl = require('../controllers/authController');
const v = require('../validators/authValidator');
const { handleValidation } = require('../middleware/validate');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.post('/register', v.register, handleValidation, authCtrl.register);
router.post('/login', v.login, handleValidation, authCtrl.login);
router.post('/forgot-password', v.forgotPassword, handleValidation, authCtrl.forgotPassword);
router.post('/reset-password', v.resetPassword, handleValidation, authCtrl.resetPassword);
router.post('/logout', authCtrl.logout);
router.get('/me', protect, authCtrl.getMe);
router.put('/me', protect, v.updateProfile, handleValidation, authCtrl.updateMe);

module.exports = router;
