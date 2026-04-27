const mongoose = require('mongoose');

const refreshSessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  sessionId: {
    type: String,
    required: true,
    unique: true
  },
  tokenHash: {
    type: String,
    required: true
  },
  expiresAt: {
    type: Date,
    required: true,
    index: { expires: 0 }
  },
  revokedAt: {
    type: Date,
    default: null
  },
  userAgent: {
    type: String,
    default: null
  },
  ipAddress: {
    type: String,
    default: null
  }
}, {
  timestamps: true
});

// Method to check if session is active
refreshSessionSchema.methods.isActive = function() {
  return this.revokedAt === null && this.expiresAt > new Date();
};

// Method to revoke session
refreshSessionSchema.methods.revoke = function() {
  this.revokedAt = new Date();
};

module.exports = mongoose.model('RefreshSession', refreshSessionSchema);
