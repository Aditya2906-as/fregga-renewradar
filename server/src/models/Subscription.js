const mongoose = require('mongoose');
const { CYCLES, CATEGORIES, STATUSES } = require('../constants');

const subscriptionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    cost: { type: Number, required: true, min: 0 },
    cycle: { type: String, enum: CYCLES, required: true },
    startDate: { type: Date, required: true },
    category: { type: String, enum: CATEGORIES, default: 'Other' },
    usage: { type: Number, min: 1, max: 5, default: 3 }, // 1 = barely use, 5 = use daily
    status: { type: String, enum: STATUSES, default: 'active' },
    notes: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: true }
);

subscriptionSchema.index({ user: 1, status: 1 });

module.exports = mongoose.model('Subscription', subscriptionSchema);