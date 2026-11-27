const mongoose = require('mongoose');

const attendeeRegistrationSchema = new mongoose.Schema(
  {
    expo: { type: mongoose.Schema.Types.ObjectId, ref: 'Expo', required: true, index: true },
    attendee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    ticketType: { type: String, enum: ['general', 'vip', 'student'], default: 'general' },
    status: { type: String, enum: ['registered', 'checked_in', 'cancelled'], default: 'registered', index: true },
    checkedInAt: Date,
    checkedInBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    notes: String,
  },
  { timestamps: true }
);

attendeeRegistrationSchema.index({ expo: 1, attendee: 1 }, { unique: true });

module.exports = mongoose.model('AttendeeRegistration', attendeeRegistrationSchema);
