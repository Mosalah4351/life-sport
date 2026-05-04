const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  phone: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    // Egyptian phone format: 010x/011x/012x/015x + 8 digits
    match: /^(010|011|012|015)\d{8}$/
  },
  name: {
    type: String,
    trim: true,
    default: null
  },
  password: {
    type: String,
    required: true,
    minlength: 8
  },
  role: {
    type: String,
    enum: ['admin', 'physio', 'patient', 'receptionist'],
    required: true
  },
  active: {
    type: Boolean,
    default: true
  },
  // Lockout fields for AUTH-04
  failedAttempts: {
    type: Number,
    default: 0
  },
  lockedUntil: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Hash password before save (NFR-SEC-01: bcrypt min 10 rounds)
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  // Use 10 rounds as per requirements
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Method to check if account is locked
userSchema.methods.isLocked = function() {
  return this.lockedUntil && this.lockedUntil > new Date();
};

// Method to increment failed attempts
userSchema.methods.incrementFailedAttempts = function() {
  this.failedAttempts += 1;
  // Lock after 5 failed attempts for 15 minutes (AUTH-04)
  if (this.failedAttempts >= 5) {
    this.lockedUntil = new Date(Date.now() + 15 * 60 * 1000);
  }
};

// Method to reset failed attempts on successful login
userSchema.methods.resetFailedAttempts = function() {
  this.failedAttempts = 0;
  this.lockedUntil = null;
};

module.exports = mongoose.model('User', userSchema);
