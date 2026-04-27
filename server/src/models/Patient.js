const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema({
  // Core fields (populated in Phase 3)
  name: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    match: /^(010|011|012|015)\d{8}$/
  },
  address: {
    type: String,
    default: null
  },
  age: {
    type: Number,
    default: null
  },
  job: {
    type: String,
    default: null
  },
  referringDoctor: {
    type: String,
    default: null
  },
  injuryDescription: {
    type: String,
    default: null
  },

  // Billing fields (populated in Phase 3)
  companyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    default: null
  },
  contractId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Contract',
    default: null
  },
  selfPayPrice: {
    type: Number,
    default: null
  },
  sessionBalance: {
    type: Number,
    default: 0
  },

  // Session limits (populated in Phase 3)
  maxSessionsPerDay: {
    type: Number,
    default: null
  },
  maxSessionsPerWeek: {
    type: Number,
    default: null
  },
  maxSessionsPerMonth: {
    type: Number,
    default: null
  },

  // Weekly schedule for absence tracking (populated in Phase 3)
  weeklySchedule: {
    type: [String],
    enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    default: []
  },

  // Status
  status: {
    type: String,
    enum: ['active', 'on_hold', 'discharged'],
    default: 'active'
  },

  // QR code (populated in Phase 3)
  qrCode: {
    type: String,
    default: null
  },

  // Reserved for future multi-branch support (NFR-SCALE-03)
  branch_id: {
    type: String,
    default: null
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Patient', patientSchema);
