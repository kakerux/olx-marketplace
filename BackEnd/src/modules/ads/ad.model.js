// BackEnd/src/modules/ads/ad.model.js

const mongoose = require('mongoose');
const { MAX_TITLE_LENGTH, MAX_DESCRIPTION_LENGTH } = require('../../config/limits');

const adSchema = new mongoose.Schema(
  {
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    // always the most specific category (Scooters, not Bikes)
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true, index: true },

    title: { type: String, required: true, trim: true, maxlength: MAX_TITLE_LENGTH },
    description: { type: String, required: true, trim: true, maxlength: MAX_DESCRIPTION_LENGTH },
    price: { type: Number, required: true, min: 0 },
    condition: { type: String, enum: ['new', 'used'], required: true },
    location: { type: String, required: true, trim: true },

    // paths like /uploads/1699999999-ab12cd.jpg, first one is the cover photo
    images: [String],

    // values for the category's extra fields, e.g. { brand: 'Honda', year: 2019 }
    attributes: { type: mongoose.Schema.Types.Mixed, default: {} },

    // new ads wait for a moderator, as in the project document
    status: { type: String, enum: ['pending', 'active', 'rejected', 'sold'], default: 'pending', index: true },

    promotedUntil: { type: Date, default: null },
  },
  { timestamps: true }
);

adSchema.index({ title: 'text', description: 'text' });

module.exports = mongoose.model('Ad', adSchema);