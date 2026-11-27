const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
  {
    expo: { type: mongoose.Schema.Types.ObjectId, ref: 'Expo', index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    type: { type: String, enum: ['feedback', 'inquiry', 'issue'], default: 'feedback', index: true },
    subject: { type: String, required: true },
    message: { type: String, required: true },
    rating: { type: Number, min: 1, max: 5 },
    status: { type: String, enum: ['open', 'responded', 'resolved'], default: 'open', index: true },
    response: String,
    respondedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    respondedAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Feedback', feedbackSchema);
