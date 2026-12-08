const { body, param } = require('express-validator');

exports.register = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 120 }),
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('role').optional().isIn(['attendee', 'exhibitor']),
  body('phone').optional().isString(),
];

exports.login = [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
];

exports.forgotPassword = [body('email').isEmail().normalizeEmail()];

exports.resetPassword = [
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('otp').matches(/^\d{6}$/).withMessage('OTP must be a 6-digit code'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
];

exports.updateProfile = [
  body('name').optional().trim().isLength({ max: 120 }),
  body('phone').optional().isString(),
  body('avatar').optional().isString(),
];

exports.idParam = [param('id').isMongoId().withMessage('Invalid ID')];
