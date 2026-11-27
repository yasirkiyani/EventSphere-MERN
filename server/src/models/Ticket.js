const mongoose = require('mongoose');
const crypto = require('crypto');

const ticketSchema = new mongoose.Schema(
  {
    registration: { type: mongoose.Schema.Types.ObjectId, ref: 'AttendeeRegistration', required: true, unique: true },
    expo: { type: mongoose.Schema.Types.ObjectId, ref: 'Expo', required: true, index: true },
    attendee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    ticketNumber: { type: String, required: true, unique: true, index: true },
    qrCode: { type: String, required: true }, // data payload used to render QR client-side
    status: { type: String, enum: ['valid', 'used', 'cancelled'], default: 'valid' },
    usedAt: Date,
  },
  { timestamps: true }
);

ticketSchema.pre('validate', function (next) {
  if (!this.ticketNumber) {
    this.ticketNumber = `TKT-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  }
  if (!this.qrCode && this.registration) {
    this.qrCode = `ES-${this.registration}-${this.ticketNumber}`;
  }
  next();
});

module.exports = mongoose.model('Ticket', ticketSchema);
