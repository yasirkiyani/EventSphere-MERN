const { body, param } = require('express-validator');

exports.sendMessage = [
  body('recipientId').isMongoId(),
  body('expoId').optional().isMongoId(),
  body('boothId').optional().isMongoId(),
  body('body').trim().notEmpty().isLength({ max: 2000 }),
];

exports.userIdParam = [param('userId').isMongoId()];
exports.notificationId = [param('id').isMongoId()];
