const User = require('../models/User');

module.exports = {
  create: (data) => User.create(data),
  findByEmail: (email) => User.findOne({ email }).select('+password +failedLoginAttempts +lockedUntil'),
  findById: (id) => User.findById(id),
  findByIdWithPassword: (id) => User.findById(id).select('+password'),
  findByEmailForReset: (email) =>
    User.findOne({ email }).select('+password +resetPasswordOtp +resetPasswordOtpExpires'),
  updateById: (id, data) => User.findByIdAndUpdate(id, data, { new: true, runValidators: true }),
  // Brute-force defense: count consecutive failures; lock the account for
  // `lockMinutes` once `maxAttempts` is reached. An expired lock starts a
  // fresh count so a legitimate user isn't locked out forever.
  recordFailedLogin: async (id, { maxAttempts = 5, lockMinutes = 15 } = {}) => {
    const user = await User.findById(id).select('+failedLoginAttempts +lockedUntil');
    if (!user) return;
    const lockExpired = user.lockedUntil && user.lockedUntil <= new Date();
    const attempts = (lockExpired ? 0 : user.failedLoginAttempts || 0) + 1;
    const update = { failedLoginAttempts: attempts };
    if (attempts >= maxAttempts) {
      update.failedLoginAttempts = 0;
      update.lockedUntil = new Date(Date.now() + lockMinutes * 60 * 1000);
    }
    await User.updateOne({ _id: id }, { $set: update });
  },
  clearFailedLogins: (id) =>
    User.updateOne({ _id: id }, { $set: { failedLoginAttempts: 0, lockedUntil: null } }),
  list: ({ role, search, page, limit }) => {
    const filter = {};
    if (role) filter.role = role;
    if (search) filter.$or = [{ name: new RegExp(search, 'i') }, { email: new RegExp(search, 'i') }];
    return User.find(filter)
      .skip(page.skip).limit(page.limit).sort('-createdAt');
  },
  count: (filter = {}) => User.countDocuments(filter),
};
