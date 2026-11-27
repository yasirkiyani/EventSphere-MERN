const { body, param } = require('express-validator');

exports.createSpeaker = [
  body('name').trim().notEmpty(),
  body('title').optional().isString(),
  body('organization').optional().isString(),
  body('bio').optional().isString(),
  body('avatar').optional().isString(),
  body('email').optional().isEmail(),
];

const sessionFields = [
  body('expo').isMongoId(),
  body('title').trim().notEmpty().isLength({ max: 200 }),
  body('description').optional().isString(),
  body('topic').optional().isString(),
  body('type').optional().isIn(['keynote', 'workshop', 'panel', 'talk', 'networking']),
  body('speaker').optional().isMongoId(),
  body('room').optional().isString(),
  body('location').optional().isString(),
  body('startTime').isISO8601(),
  body('endTime').isISO8601(),
  body('capacity').optional().isInt({ min: 0 }),
];

exports.createSession = sessionFields;
exports.updateSession = sessionFields.map((f) => f.optional({ nullable: true }));
exports.sessionId = [param('id').isMongoId()];
exports.sessionParam = [param('sessionId').isMongoId()];
