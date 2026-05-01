const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true,
    index: true
  },
  timestamp: {
    type: Date,
    required: true,
    default: Date.now
  },
  method: {
    type: String,
    enum: ['qr', 'manual'],
    required: true
  },
  checkedInBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  overrideReason: {
    type: String,
    default: null
  },
  excusedAbsence: {
    type: Boolean,
    default: false
  },
  dayKey: {
    type: String,
    required: true,
    index: true
  },
  acknowledgedClinicalNotes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient.clinicalNotes'
  }]
}, {
  timestamps: true
});

// Compound index for efficient lookup and limit checks (D-06a)
attendanceSchema.index({ patientId: 1, dayKey: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
