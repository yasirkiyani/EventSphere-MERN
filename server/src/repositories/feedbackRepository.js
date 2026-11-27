const Feedback = require('../models/Feedback');
const { paginate } = require('../utils/helpers');

module.exports = {
  create: (data) => Feedback.create(data),
  findById: (id) => Feedback.findById(id).populate('user', 'name email role').populate('expo', 'title'),
  list: async ({ type, status, expo, page = 1, limit = 20 }) => {
    const filter = {};
    if (type) filter.type = type;
    if (status) filter.status = status;
    if (expo) filter.expo = expo;
    const p = paginate(page, limit);
    const [items, total] = await Promise.all([
      Feedback.find(filter).populate('user', 'name email').populate('expo', 'title').skip(p.skip).limit(p.limit).sort('-createdAt'),
      Feedback.countDocuments(filter),
    ]);
    return { items, total, page: p.page, limit: p.limit, pages: Math.ceil(total / p.limit) };
  },
  listMine: async (userId) => {
    const items = await Feedback.find({ user: userId }).populate('expo', 'title').sort('-createdAt').limit(50);
    return items;
  },
  updateById: (id, data) => Feedback.findByIdAndUpdate(id, data, { new: true }),
};
