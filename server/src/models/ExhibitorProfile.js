const mongoose = require('mongoose');

const exhibitorProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization' },
    companyName: { type: String, required: true, trim: true },
    logo: String,
    description: String,
    category: { type: String, enum: ['Technology', 'Healthcare', 'Education', 'Manufacturing', 'Finance', 'Retail', 'Automotive', 'Other'], default: 'Other', index: true },
    website: String,
    email: String,
    phone: String,
    address: String,
    products: [{ name: String, description: String }],
    documents: [{ type: String }],
    staff: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    isVerified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ExhibitorProfile', exhibitorProfileSchema);
