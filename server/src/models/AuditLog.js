const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  actionType: {
    type: String,
    required: true,
    enum: [
      'STAFF_ACCOUNT_CREATED',
      'PASSWORD_RESET',
      'ROLE_CHANGED',
      'ACTIVE_STATUS_CHANGED',
      'AUTH_LOCK',
      'AUTH_UNLOCK',
      'MANUAL_CHECKIN'
    ]
  },
  actorUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  targetUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  timestamp: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  outcome: {
    type: String,
    required: true,
    enum: ['SUCCESS', 'FAILURE']
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  reason: {
    type: String,
    default: null
  }
}, {
  timestamps: true
});

// Compound index for efficient queries
auditLogSchema.index({ actorUserId: 1, timestamp: -1 });
auditLogSchema.index({ targetUserId: 1, timestamp: -1 });
auditLogSchema.index({ actionType: 1, timestamp: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
