---
wave: 1
depends_on: []
requirements_addressed: [NFR-SCALE-03]
files_modified:
  - server/src/models/User.js
  - server/src/models/RefreshSession.js
  - server/src/models/AuditLog.js
autonomous: true
---

# Plan 01: Database Models and Schema Foundation

## Objective

Create the core database models (User, RefreshSession, AuditLog) with Mongoose schemas that support authentication, session management, and audit logging. Reserve `branch_id` field in Patient model for future multi-branch support.

## Tasks

### Task 1: Create User model with auth fields

<read_first>
- .planning/phases/01-auth-security-foundation/01-RESEARCH.md (for bcrypt rounds, phone validation pattern)
- .planning/REQUIREMENTS.md (for AUTH-01 phone format, NFR-SEC-01 bcrypt requirements)
</read_first>

<action>
Create file `server/src/models/User.js` with the following Mongoose schema:

```javascript
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
  phone: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    // Egyptian phone format: 010x/011x/012x/015x + 8 digits
    match: /^(010|011|012|015)\d{8}$/
  },
  password: {
    type: String,
    required: true,
    minlength: 8
  },
  role: {
    type: String,
    enum: ['admin', 'physio', 'patient'],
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
```
</action>

<acceptance_criteria>
- File `server/src/models/User.js` exists
- File contains `userSchema` with `phone`, `password`, `role`, `active`, `failedAttempts`, `lockedUntil` fields
- `phone` field has regex match `/^(010|011|012|015)\d{8}$/`
- `role` enum includes `['admin', 'physio', 'patient']`
- Pre-save hook hashes password with bcrypt rounds 10
- Schema has `comparePassword`, `isLocked`, `incrementFailedAttempts`, `resetFailedAttempts` methods
- `incrementFailedAttempts` locks account after 5 attempts for 15 minutes
</acceptance_criteria>

### Task 2: Create RefreshSession model for token rotation

<read_first>
- .planning/phases/01-auth-security-foundation/01-CONTEXT.md (for D-01, D-02, D-03 token lifecycle decisions)
- .planning/phases/01-auth-security-foundation/01-RESEARCH.md (for refresh session pattern)
</read_first>

<action>
Create file `server/src/models/RefreshSession.js` with the following Mongoose schema:

```javascript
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
    index: { expires: 0 } // TTL index for auto-cleanup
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
```
</action>

<acceptance_criteria>
- File `server/src/models/RefreshSession.js` exists
- Schema has `userId`, `sessionId`, `tokenHash`, `expiresAt`, `revokedAt`, `userAgent`, `ipAddress` fields
- `expiresAt` has TTL index for auto-cleanup
- Schema has `isActive` and `revoke` methods
- `isActive` returns false if revoked or expired
</acceptance_criteria>

### Task 3: Create AuditLog model for admin action tracking

<read_first>
- .planning/phases/01-auth-security-foundation/01-CONTEXT.md (for D-13, D-14, D-15, D-16 audit trail decisions)
- .planning/REQUIREMENTS.md (for NFR-SEC-06 audit logging requirements)
</read_first>

<action>
Create file `server/src/models/AuditLog.js` with the following Mongoose schema:

```javascript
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
      'MANUAL_CHECKIN' // For future Phase 4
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
```
</action>

<acceptance_criteria>
- File `server/src/models/AuditLog.js` exists
- Schema has `actionType`, `actorUserId`, `targetUserId`, `timestamp`, `outcome`, `metadata`, `reason` fields
- `actionType` enum includes all required action types
- Schema has compound indexes on `actorUserId+timestamp`, `targetUserId+timestamp`, `actionType+timestamp`
- `timestamp` defaults to Date.now
</acceptance_criteria>

### Task 4: Create Patient model with branch_id reservation

<read_first>
- .planning/REQUIREMENTS.md (for NFR-SCALE-03 branch_id reservation)
- .planning/phases/01-auth-security-foundation/01-RESEARCH.md (for model structure)
</read_first>

<action>
Create file `server/src/models/Patient.js` with the following Mongoose schema:

```javascript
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
```
</action>

<acceptance_criteria>
- File `server/src/models/Patient.js` exists
- Schema has `branch_id` field reserved for future multi-branch support
- Schema has all core fields: `name`, `phone`, `address`, `age`, `job`, `referringDoctor`, `injuryDescription`
- Schema has billing fields: `companyId`, `contractId`, `selfPayPrice`, `sessionBalance`
- Schema has session limit fields: `maxSessionsPerDay`, `maxSessionsPerWeek`, `maxSessionsPerMonth`
- Schema has `weeklySchedule` array for absence tracking
- Schema has `status` enum with `['active', 'on_hold', 'discharged']`
- `phone` field has regex match `/^(010|011|012|015)\d{8}$/`
</acceptance_criteria>

## Verification Criteria

- All model files exist in `server/src/models/`
- User model supports phone validation, password hashing, lockout state
- RefreshSession model supports token rotation and session revocation
- AuditLog model supports structured audit events with actor/target tracking
- Patient model reserves `branch_id` field for future multi-branch support
- All schemas have appropriate indexes for query performance

## Must-Haves (Goal-Backward Verification)

- User model can store Egyptian phone numbers and bcrypt-hashed passwords
- User model tracks failed login attempts and lockout state
- RefreshSession model enables multi-device session support (D-02)
- RefreshSession model supports session-specific revocation (D-03)
- AuditLog model captures all admin-sensitive actions with actor/target/timestamp (D-13, D-14)
- Patient model has `branch_id` field reserved (NFR-SCALE-03)
