const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['absence', 'low_balance', 'zero_balance', 'clinical'],
    required: true,
    index: true
  },
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true,
    index: true
  },
  severity: {
    type: String,
    enum: ['info', 'warning', 'critical'],
    default: 'warning'
  },
  message: { type: String, required: true },
  messageAr: { type: String, default: null }, // Arabic translation
  status: {
    type: String,
    enum: ['active', 'acknowledged', 'resolved'],
    default: 'active'
  },
  resolvedAt: { type: Date, default: null },
  resolvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  resolutionAction: {
    type: String,
    enum: ['contacted', 'on_hold', null],
    default: null
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }, // SMS status, consecutive count, etc.
}, { timestamps: true });

// Deduplication: max one active alert per type per patient
alertSchema.index({ type: 1, patientId: 1, status: 1 });
// Dashboard query: all active alerts sorted by creation
alertSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Alert', alertSchema);
