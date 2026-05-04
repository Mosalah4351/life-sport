const mongoose = require('mongoose');

const clinicalNoteSchema = new mongoose.Schema({
  body: {
    type: String,
    required: true
  },
  severity: {
    type: String,
    enum: ['info', 'warning', 'critical'],
    default: 'info'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  deactivatedAt: {
    type: Date,
    default: null
  },
  deactivatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  }
}, { timestamps: true });

const doctorVisitNoteSchema = new mongoose.Schema({
  body: {
    type: String,
    required: true
  },
  doctorType: {
    type: String,
    required: true
  },
  visitDate: {
    type: Date,
    default: Date.now
  },
  instructions: {
    type: String,
    default: null
  },
  // DOC-03/04: Acknowledgment status
  acknowledged: {
    type: Boolean,
    default: false
  },
  acknowledgedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  acknowledgedAt: {
    type: Date,
    default: null
  },
  ackComment: {
    type: String,
    trim: true,
    default: null
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, { timestamps: true });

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
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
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
    default: 0,
    min: [0, 'Session balance cannot be negative']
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

  // Clinical artifacts (Phase 5)
  clinicalNotes: [clinicalNoteSchema],

  doctorVisitNotes: [doctorVisitNoteSchema],

  treatmentProgram: [{
    modality: {
      type: String,
      enum: ['MAGN', 'TENS', 'LASER', 'IR', 'MASSAGE', 'US'],
      required: [true, 'Modality name is required']
    },
    durationMinutes: {
      type: Number,
      required: [function() {
        return this.isActive === true;
      }, 'Duration is required for active modalities'],
      validate: {
        validator: function(v) {
          // If not active, null/undefined is fine. If active, must be integer > 0.
          if (this.isActive) {
            return Number.isInteger(v) && v > 0;
          }
          return v === null || v === undefined || (Number.isInteger(v) && v >= 0);
        },
        message: 'Active treatment rows must have an integer duration greater than 0'
      }
    },
    isActive: {
      type: Boolean,
      default: true
    }
  }],

  // Reserved for future multi-branch support (NFR-SCALE-03)
  branch_id: {
    type: String,
    default: null
  }
}, {
  timestamps: true
});

// Optimized index for dashboard refill queue (NFR-PERF-02)
patientSchema.index({ status: 1, sessionBalance: 1 });

module.exports = mongoose.model('Patient', patientSchema);
