const Expo = require('../models/Expo');
const { paginate } = require('../utils/helpers');

module.exports = {
  create: (data) => Expo.create(data),
  findById: (id) => Expo.findById(id).populate('organizer', 'name email').populate('organization', 'name logo'),
  findBySlug: (slug) => Expo.findOne({ slug }),
  updateById: (id, data) => Expo.findByIdAndUpdate(id, data, { new: true, runValidators: true }),
  deleteById: (id) => Expo.findByIdAndDelete(id),
  list: async ({ status, category, search, upcoming, page = 1, limit = 20 }) => {
    const filter = {};
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (search) filter.$or = [{ title: new RegExp(search, 'i') }, { venue: new RegExp(search, 'i') }, { location: new RegExp(search, 'i') }];
    if (upcoming) filter.startDate = { $gte: new Date(Date.now() - 86400000) };
    const p = paginate(page, limit);
    const [items, total] = await Promise.all([
      Expo.find(filter).populate('organizer', 'name').skip(p.skip).limit(p.limit).sort('startDate'),
      Expo.countDocuments(filter),
    ]);
    return { items, total, page: p.page, limit: p.limit, pages: Math.ceil(total / p.limit) };
  },
  count: (filter = {}) => Expo.countDocuments(filter),
};
