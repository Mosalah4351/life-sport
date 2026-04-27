const mongoose = require('mongoose');

const contractSchema = new mongoose.Schema({
  companyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: true
  },
  packageSize: {
    type: Number,
    required: true,
    min: 1
  },
  pricePerSession: {
    type: Number,
    required: true,
    min: 0
  },
  active: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index for fast company lookups
contractSchema.index({ companyId: 1, active: 1 });

module.exports = mongoose.model('Contract', contractSchema);
