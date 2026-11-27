const ExhibitorApplication = require('../models/ExhibitorApplication');
const ExhibitorProfile = require('../models/ExhibitorProfile');

module.exports = {
  // profiles
  createProfile: (data) => ExhibitorProfile.create(data),
  findProfileByUser: (userId) => ExhibitorProfile.findOne({ user: userId }).populate('staff', 'name email'),
  findProfileById: (id) => ExhibitorProfile.findById(id).populate('user', 'name email'),
  updateProfile: (id, data) => ExhibitorProfile.findByIdAndUpdate(id, data, { new: true, runValidators: true }),
  listProfiles: ({ category, search, page, limit }) => {
    const filter = {};
    if (category) filter.category = category;
    if (search) filter.$or = [{ companyName: new RegExp(search, 'i') }, { description: new RegExp(search, 'i') }];
    return ExhibitorProfile.find(filter)
      .populate('user', 'name email avatar').skip(page.skip).limit(page.limit).sort('-createdAt');
  },
  countProfiles: (filter = {}) => ExhibitorProfile.countDocuments(filter),
  // applications
  createApplication: (data) => ExhibitorApplication.create(data),
  findApplicationById: (id) => ExhibitorApplication.findById(id)
    .populate(['expo', 'exhibitor', 'profile'])
    .populate({ path: 'booth', select: 'boothNumber hall', populate: { path: 'hall', select: 'name' } })
    .populate({ path: 'booths', select: 'boothNumber hall', populate: { path: 'hall', select: 'name' } })
    .populate({ path: 'boothChangeRequest.booth', select: 'boothNumber hall', populate: { path: 'hall', select: 'name' } })
    .populate({ path: 'boothChangeRequest.booths', select: 'boothNumber hall', populate: { path: 'hall', select: 'name' } }),
  findApplication: (expoId, userId) =>
    ExhibitorApplication.findOne({ expo: expoId, exhibitor: userId }).populate('booth'),
  listApplications: ({ expo, status, page, limit }) => {
    const filter = {};
    if (expo) filter.expo = expo;
    if (status) filter.status = status;
    return ExhibitorApplication.find(filter)
      .populate('expo', 'title startDate').populate('exhibitor', 'name email').populate('profile', 'companyName logo')
      .populate({ path: 'booth', select: 'boothNumber hall', populate: { path: 'hall', select: 'name' } })
      .populate({ path: 'booths', select: 'boothNumber hall', populate: { path: 'hall', select: 'name' } })
      .populate({ path: 'boothChangeRequest.booth', select: 'boothNumber hall', populate: { path: 'hall', select: 'name' } })
      .populate({ path: 'boothChangeRequest.booths', select: 'boothNumber hall', populate: { path: 'hall', select: 'name' } })
      .skip(page.skip).limit(page.limit).sort('-createdAt');
  },
  countApplications: (filter = {}) => ExhibitorApplication.countDocuments(filter),
  updateApplication: (id, data) => ExhibitorApplication.findByIdAndUpdate(id, data, { new: true }),
};
