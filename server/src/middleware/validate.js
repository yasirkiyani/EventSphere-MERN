const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

// express-validator must be a dep — lightweight custom validator alternative:
// schemas are defined in validators/*.js as middleware arrays using a tiny
// chainable helper to avoid an extra dependency.
const { body, param, query } = require('express-validator');

const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

module.exports = { handleValidation, body, param, query, AppError };
