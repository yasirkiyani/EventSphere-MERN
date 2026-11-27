const mongoose = require('mongoose');

const hallSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    expo: { type: mongoose.Schema.Types.ObjectId, ref: 'Expo', required: true, index: true },
    floor: { type: String, default: 'Ground' },
    description: String,
    capacity: Number,
  },
  { timestamps: true }
);

const boothSchema = new mongoose.Schema(
  {
    hall: { type: mongoose.Schema.Types.ObjectId, ref: 'Hall', required: true, index: true },
    expo: { type: mongoose.Schema.Types.ObjectId, ref: 'Expo', required: true, index: true },
    boothNumber: { type: String, required: true, trim: true },
    size: { type: String, enum: ['S', 'M', 'L', 'XL'], default: 'M' },
    type: { type: String, enum: ['standard', 'corner', 'island', 'premium'], default: 'standard' },
    price: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ['available', 'reserved', 'pending', 'occupied'], default: 'available', index: true },
    x: { type: Number, default: 0 }, // floor plan coordinates
    y: { type: Number, default: 0 },
    width: { type: Number, default: 2 },
    height: { type: Number, default: 2 },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    application: { type: mongoose.Schema.Types.ObjectId, ref: 'ExhibitorApplication' },
  },
  { timestamps: true }
);

boothSchema.index({ hall: 1, boothNumber: 1 }, { unique: true });

module.exports = { Hall: mongoose.model('Hall', hallSchema), Booth: mongoose.model('Booth', boothSchema) };
