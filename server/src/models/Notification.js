const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    expo: { type: mongoose.Schema.Types.ObjectId, ref: 'Expo' },
    type: {
      type: String,
      enum: ['application', 'booth', 'schedule', 'message', 'announcement', 'registration', 'system'],
      default: 'system',
      index: true,
    },
    title: { type: String, required: true },
    body: String,
    link: String,
    read: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
