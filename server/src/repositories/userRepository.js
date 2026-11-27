const User = require('../models/User');

module.exports = {
  create: (data) => User.create(data),
  findByEmail: (email) => User.findOne({ email }).select('+password'),
  findById: (id) => User.findById(id),
  findByIdWithPassword: (id) => User.findById(id).select('+password'),
  findByResetToken: (token) =>
    User.findOne({ resetPasswordToken: token, resetPasswordExpires: { $gt: Date.now() } }).select('+resetPasswordToken +resetPasswordExpires'),
  updateById: (id, data) => User.findByIdAndUpdate(id, data, { new: true, runValidators: true }),
  list: ({ role, search, page, limit }) => {
    const filter = {};
    if (role) filter.role = role;
    if (search) filter.$or = [{ name: new RegExp(search, 'i') }, { email: new RegExp(search, 'i') }];
    return User.find(filter)
      .skip(page.skip).limit(page.limit).sort('-createdAt');
  },
  count: (filter = {}) => User.countDocuments(filter),
};
