const mongoose = require('mongoose');

const speakerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    title: String,
    organization: String,
    bio: String,
    avatar: String,
    email: String,
  },
  { timestamps: true }
);

const sessionSchema = new mongoose.Schema(
  {
    expo: { type: mongoose.Schema.Types.ObjectId, ref: 'Expo', required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: String,
    topic: String,
    type: { type: String, enum: ['keynote', 'workshop', 'panel', 'talk', 'networking'], default: 'talk' },
    speaker: { type: mongoose.Schema.Types.ObjectId, ref: 'Speaker' },
    room: String,
    location: String,
    startTime: { type: Date, required: true, index: true },
    endTime: { type: Date, required: true },
    capacity: { type: Number, default: 0 },
    status: { type: String, enum: ['scheduled', 'cancelled', 'completed'], default: 'scheduled' },
  },
  { timestamps: true }
);

sessionSchema.index({ expo: 1, startTime: 1 });
sessionSchema.index({ speaker: 1, startTime: 1 });

module.exports = { Speaker: mongoose.model('Speaker', speakerSchema), Session: mongoose.model('Session', sessionSchema) };
