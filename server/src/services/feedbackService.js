const AppError = require('../utils/AppError');
const feedbackRepo = require('../repositories/feedbackRepository');
const activityRepo = require('../repositories/activityRepository');
const notificationService = require('./notificationService');

const submit = async (data) => {
  const fb = await feedbackRepo.create(data);
  return fb;
};

const respond = async (id, { response, status }, adminId) => {
  const fb = await feedbackRepo.findById(id);
  if (!fb) throw new AppError('Feedback not found', 404);
  const updated = await feedbackRepo.updateById(id, {
    response, status: status || 'responded', respondedBy: adminId, respondedAt: new Date(),
  });
  if (fb.user) {
    const portal = { admin: 'admin', exhibitor: 'exhibitor', attendee: 'attendee' }[(fb.user.role || 'attendee')] || 'attendee';
    await notificationService.create({
      user: fb.user._id || fb.user, expo: fb.expo?._id || fb.expo, type: 'system',
      title: 'Response to your feedback', body: response.slice(0, 140), link: `/${portal}/feedback`,
    });
  }
  await activityRepo.log({ actor: adminId, action: 'feedback.responded', entity: 'Feedback', entityId: id });
  return updated;
};

module.exports = { submit, respond };
