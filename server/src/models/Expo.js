const mongoose = require('mongoose');

const expoSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    description: String,
    theme: String,
    category: { type: String, enum: ['Technology', 'Healthcare', 'Education', 'Manufacturing', 'Finance', 'Retail', 'Automotive', 'Other'], default: 'Other', index: true },
    startDate: { type: Date, required: true, index: true },
    endDate: { type: Date, required: true, index: true },
    venue: String,
    location: String,
    banner: String,
    gallery: [{ type: String }],
    registrationOpensAt: { type: Date },
    registrationClosesAt: { type: Date },
    capacity: { type: Number, default: 0 }, // 0 = unlimited
    status: { type: String, enum: ['draft', 'published', 'completed', 'cancelled'], default: 'draft', index: true },
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization' },
  },
  { timestamps: true }
);

expoSchema.index({ status: 1, startDate: 1 });

module.exports = mongoose.model('Expo', expoSchema);
