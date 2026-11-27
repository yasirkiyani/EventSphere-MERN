const { body } = require('express-validator');

exports.submit = [
  body('type').optional().isIn(['feedback', 'inquiry', 'issue']),
  body('subject').trim().notEmpty().isLength({ max: 200 }),
  body('message').trim().notEmpty().isLength({ max: 5000 }),
  body('rating').optional().isInt({ min: 1, max: 5 }),
  body('expoId').optional().isMongoId(),
];

exports.respond = [
  body('response').trim().notEmpty().isLength({ max: 5000 }),
  body('status').optional().isIn(['open', 'responded', 'resolved']),
];
