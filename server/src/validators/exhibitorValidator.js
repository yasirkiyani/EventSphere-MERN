const { body, param } = require('express-validator');

exports.apply = [
  body('expoId').isMongoId(),
  body('pitch').optional().isString().isLength({ max: 2000 }),
];

exports.review = [
  body('action').isIn(['approved', 'rejected', 'under_review']),
  body('boothId').optional().isMongoId(),
  body('reason').optional().isString().isLength({ max: 1000 }),
  body('notes').optional().isString().isLength({ max: 1000 }),
];

exports.reserveBooth = [
  body('boothId').optional().isMongoId(),
  body('boothIds').optional().isArray({ min: 1 }),
  body('boothIds.*').optional().isMongoId(),
];

exports.boothChangeRequest = [
  body('boothId').optional().isMongoId(),
  body('boothIds').optional().isArray({ min: 1 }),
  body('boothIds.*').optional().isMongoId(),
  body('note').optional().isString().isLength({ max: 500 }),
];

exports.reassignBooth = [
  body('boothId').optional().isMongoId(),
  body('boothIds').optional().isArray({ min: 1 }),
  body('boothIds.*').optional().isMongoId(),
  body('note').optional().isString().isLength({ max: 500 }),
];

exports.updateProfile = [
  body('companyName').optional().trim().isLength({ max: 200 }),
  body('description').optional().isString().isLength({ max: 5000 }),
  body('category').optional().isIn(['Technology', 'Healthcare', 'Education', 'Manufacturing', 'Finance', 'Retail', 'Automotive', 'Other']),
  body('website').optional().isString(),
  body('email').optional().isEmail(),
  body('phone').optional().isString(),
  body('address').optional().isString(),
  body('products').optional().isArray(),
  body('documents').optional().isArray(),
];

exports.profileId = [param('id').isMongoId()];
exports.expoBoothParams = [param('expoId').isMongoId(), param('boothId').isMongoId()];
