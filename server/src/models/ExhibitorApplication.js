const mongoose = require('mongoose');

const exhibitorApplicationSchema = new mongoose.Schema(
  {
    expo: { type: mongoose.Schema.Types.ObjectId, ref: 'Expo', required: true, index: true },
    exhibitor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    profile: { type: mongoose.Schema.Types.ObjectId, ref: 'ExhibitorProfile' },
    companyName: { type: String, required: true },
    category: String,
    pitch: String,
    documents: [{ type: String }],
    booth: { type: mongoose.Schema.Types.ObjectId, ref: 'Booth' },
    booths: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Booth' }],
    boothChangeRequest: {
      booth: { type: mongoose.Schema.Types.ObjectId, ref: 'Booth' },
      booths: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Booth' }],
      status: { type: String, enum: ['pending', 'approved', 'rejected'] },
      note: String,
      requestedAt: Date,
    },
    status: { type: String, enum: ['pending', 'under_review', 'approved', 'rejected', 'withdrawn'], default: 'pending', index: true },
    rejectionReason: String,
    adminNotes: String,
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
    history: [{
      action: { type: String },
      by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      note: String,
      at: { type: Date, default: Date.now },
    }],
  },
  { timestamps: true }
);

exhibitorApplicationSchema.index({ expo: 1, exhibitor: 1 }, { unique: true });

module.exports = mongoose.model('ExhibitorApplication', exhibitorApplicationSchema);
