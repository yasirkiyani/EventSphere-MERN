const { body, param } = require('express-validator');

exports.register = [
  body('ticketType').optional().isIn(['general', 'vip', 'student']),
];

exports.checkIn = [body('ticketNumber').trim().notEmpty()];

exports.registrationId = [param('id').isMongoId()];
