const ActivityLog = require('../models/ActivityLog');

module.exports = {
  log: (data) => ActivityLog.create(data).catch(() => {}),
  recent: (limit = 20) => ActivityLog.find().populate('actor', 'name role').sort('-createdAt').limit(limit),
};
