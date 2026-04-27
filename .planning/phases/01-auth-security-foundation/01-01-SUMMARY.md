---
phase: 01
plan: 01
subsystem: database-models
tags: [auth, security, mongodb, mongoose]
dependency_graph:
  requires: []
  provides: [User, RefreshSession, AuditLog, Patient models]
  affects: [AuthService, AdminService, auth middleware, routes]
tech_stack:
  added: [mongoose]
  patterns: [Mongoose schema, bcrypt password hashing, TTL index, compound indexes]
key_files:
  created:
    - server/src/models/User.js
    - server/src/models/RefreshSession.js
    - server/src/models/AuditLog.js
    - server/src/models/Patient.js
  modified: []
decisions:
  - Phone validation uses regex pattern /^(010|011|012|015)\d{8}$/ for Egyptian format
  - Bcrypt uses 10 rounds per NFR-SEC-01
  - Lockout after 5 failed attempts for 15 minutes per AUTH-04
  - RefreshSession uses TTL index for automatic cleanup per D-03
  - AuditLog captures all admin-sensitive actions with actor/target/timestamp per D-13, D-14
metrics:
  duration: ~5 minutes
  completed: "2026-04-27"
  tasks: 4
  files: 4
---

# Phase 01 Plan 01: Database Models and Schema Foundation Summary

## Objective

Create the core database models (User, RefreshSession, AuditLog) with Mongoose schemas that support authentication, session management, and audit logging. Reserve `branch_id` field in Patient model for future multi-branch support.

## Completed Tasks

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Create User model with auth fields | 5918076 | server/src/models/User.js |
| 2 | Create RefreshSession model | 19a2364 | server/src/models/RefreshSession.js |
| 3 | Create AuditLog model | 19a2364 | server/src/models/AuditLog.js |
| 4 | Create Patient model with branch_id | 19a2364 | server/src/models/Patient.js |

## Implementation Details

### User Model (server/src/models/User.js)
- **Phone validation**: Regex `/^(010|011|012|015)\d{8}$/` for Egyptian phone format
- **Password hashing**: bcrypt with 10 rounds (NFR-SEC-01)
- **Role enum**: `['admin', 'physio', 'patient']`
- **Lockout fields**: `failedAttempts`, `lockedUntil`
- **Methods**:
  - `comparePassword(candidatePassword)` - compares bcrypt hash
  - `isLocked()` - checks if account is currently locked
  - `incrementFailedAttempts()` - increments counter, locks after 5 attempts for 15 minutes
  - `resetFailedAttempts()` - clears lockout state on successful login

### RefreshSession Model (server/src/models/RefreshSession.js)
- **Fields**: userId, sessionId, tokenHash, expiresAt (TTL index), revokedAt, userAgent, ipAddress
- **TTL index**: Automatic cleanup when token expires
- **Methods**:
  - `isActive()` - returns false if revoked or expired
  - `revoke()` - sets revokedAt timestamp

### AuditLog Model (server/src/models/AuditLog.js)
- **Action types**: STAFF_ACCOUNT_CREATED, PASSWORD_RESET, ROLE_CHANGED, ACTIVE_STATUS_CHANGED, AUTH_LOCK, AUTH_UNLOCK, MANUAL_CHECKIN
- **Outcome enum**: SUCCESS, FAILURE
- **Compound indexes**: actorUserId+timestamp, targetUserId+timestamp, actionType+timestamp

### Patient Model (server/src/models/Patient.js)
- **Core fields**: name, phone, address, age, job, referringDoctor, injuryDescription
- **Billing fields**: companyId, contractId, selfPayPrice, sessionBalance
- **Session limits**: maxSessionsPerDay, maxSessionsPerWeek, maxSessionsPerMonth
- **Weekly schedule**: array of day names for absence tracking
- **Status enum**: active, on_hold, discharged
- **branch_id**: Reserved for future multi-branch support (NFR-SCALE-03)

## Verification Results

All acceptance criteria from 01-PLAN.md verified:
- ✅ User model exists with phone regex, bcrypt 10 rounds, lockout after 5 attempts
- ✅ RefreshSession has TTL index, isActive returns false if revoked/expired
- ✅ AuditLog has all action types, compound indexes, timestamp default
- ✅ Patient model has branch_id field reserved

## Known Stubs

None - all models are production-ready with complete schema definitions.

## Threat Flags

None - model definitions are schema-only with no network exposure.

## Deviations from Plan

None - plan executed exactly as written.

## Commits

- `5918076` feat(01-01): create User model with auth fields
- `19a2364` feat(01-01): create RefreshSession, AuditLog, and Patient models