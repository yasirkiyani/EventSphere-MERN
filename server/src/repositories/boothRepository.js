const { Hall, Booth } = require('../models/Booth');

module.exports = {
  createHall: (data) => Hall.create(data),
  findHallById: (id) => Hall.findById(id),
  listHalls: (expoId) => Hall.find({ expo: expoId }).sort('floor name'),
  updateHall: (id, data) => Hall.findByIdAndUpdate(id, data, { new: true }),
  deleteHall: (id) => Hall.findByIdAndDelete(id),

  createBooth: (data) => Booth.create(data),
  findBoothById: (id) => Booth.findById(id).populate(['hall', 'assignedTo', 'application']),
  listBooths: ({ expo, hall, status, page, limit }) => {
    const filter = {};
    if (expo) filter.expo = expo;
    if (hall) filter.hall = hall;
    if (status) filter.status = status;
    return Booth.find(filter).populate('hall', 'name floor').populate('assignedTo', 'name email')
      .skip(page.skip).limit(page.limit).sort('boothNumber');
  },
  countBooths: (filter = {}) => Booth.countDocuments(filter),
  findBoothInHall: (hallId, boothNumber) => Booth.findOne({ hall: hallId, boothNumber }),
  updateBooth: (id, data) => Booth.findByIdAndUpdate(id, data, { new: true }),
  // Prevent double booking at application level
  findBoothByApplication: (applicationId, excludeBoothId = null) =>
    Booth.findOne({ application: applicationId, ...(excludeBoothId ? { _id: { $ne: excludeBoothId } } : {}) }),
  boothStats: async (expoId) => {
    const [total, byStatus] = await Promise.all([
      Booth.countDocuments({ expo: expoId }),
      Booth.aggregate([{ $match: { expo: new (require('mongoose').Types.ObjectId)(expoId) } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);
    return { total, byStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.count])) };
  },
};
