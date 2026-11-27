const AppError = require('../utils/AppError');

// Ensures the authenticated user owns the resource or is an admin.
const requireOwnership = (getOwnerId) => (req, res, next) => {
  const ownerId = getOwnerId(req);
  if (req.user.role === 'admin') return next();
  if (!ownerId || ownerId.toString() !== req.user._id.toString()) {
    return next(new AppError('Forbidden: you do not own this resource', 403));
  }
  next();
};

module.exports = { requireOwnership };
