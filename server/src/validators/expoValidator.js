const { body } = require('express-validator');

const expoFields = [
  body('title').trim().notEmpty().isLength({ max: 200 }),
  body('description').optional().isString(),
  body('theme').optional().isString(),
  body('category').optional().isIn(['Technology', 'Healthcare', 'Education', 'Manufacturing', 'Finance', 'Retail', 'Automotive', 'Other']),
  body('startDate').isISO8601().withMessage('Valid start date required'),
  body('endDate').isISO8601().withMessage('Valid end date required'),
  body('venue').optional().isString(),
  body('location').optional().isString(),
  body('banner').optional().isString(),
  body('gallery').optional().isArray(),
  body('registrationOpensAt').optional().isISO8601(),
  body('registrationClosesAt').optional().isISO8601(),
  body('capacity').optional().isInt({ min: 0 }),
  body('status').optional().isIn(['draft', 'published', 'completed', 'cancelled']),
];

exports.createExpo = expoFields;
exports.updateExpo = expoFields.map((f) => {
  // make all optional on update
  return f.optional({ nullable: true });
});

exports.announce = [
  body('title').trim().notEmpty().isLength({ max: 200 }),
  body('body').trim().notEmpty().isLength({ max: 2000 }),
];
