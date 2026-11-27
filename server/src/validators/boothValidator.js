const { body } = require('express-validator');

exports.createHall = [
  body('expo').isMongoId(),
  body('name').trim().notEmpty(),
  body('floor').optional().isString(),
  body('description').optional().isString(),
  body('capacity').optional().isInt({ min: 0 }),
];

exports.createBooth = [
  body('hall').isMongoId(),
  body('boothNumber').trim().notEmpty(),
  body('size').optional().isIn(['S', 'M', 'L', 'XL']),
  body('type').optional().isIn(['standard', 'corner', 'island', 'premium']),
  body('price').optional().isFloat({ min: 0 }),
  body('x').optional().isFloat(),
  body('y').optional().isFloat(),
  body('width').optional().isFloat({ min: 0.5 }),
  body('height').optional().isFloat({ min: 0.5 }),
];

exports.bulkBooths = [
  body('booths').isArray({ min: 1, max: 500 }),
  body('booths.*.boothNumber').trim().notEmpty(),
  body('booths.*.size').optional().isIn(['S', 'M', 'L', 'XL']),
  body('booths.*.type').optional().isIn(['standard', 'corner', 'island', 'premium']),
  body('booths.*.price').optional().isFloat({ min: 0 }),
  body('booths.*.x').optional().isFloat(),
  body('booths.*.y').optional().isFloat(),
];

exports.updateBoothStatus = [body('status').isIn(['available', 'reserved', 'pending', 'occupied'])];
