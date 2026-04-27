---
phase: 01-auth-security-foundation
plan: 05
subsystem: admin
tags: [admin, staff-provisioning, audit, rbac, security]

# Dependency graph
requires:
  - phase: 01
    provides: User model, AuditLog model, RBAC guard
provides:
  - Admin staff provisioning API
  - Password reset flow
  - Audit logging for admin actions
affects: [admin, auth, security]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "AdminService.createStaff: validates payload, creates User, hashes password via pre-save"
    - "AdminService.resetPassword: finds user by ID, updates password via pre-save"
    - "AuditLog on STAFF_ACCOUNT_CREATED and PASSWORD_RESET"

key-files:
  created: []
  modified:
    - server/src/controllers/admin.controller.js
    - server/src/services/AdminService.js
    - server/src/routes/admin.routes.js

key-decisions:
  - "actorUserId passed from req.user for audit traceability"
  - "Passwords never returned in API response"
  - "Pre-save hook handles bcrypt hashing automatically"

requirements-completed: [AUTH-05, AUTH-06, AUTH-07, AUTH-08, AUTH-09, NFR-SEC-01, NFR-SEC-06]

# Metrics
duration: 5min
completed: 2026-04-27
---

# Plan 05: Admin Staff Provisioning API wiring Summary

**Admin staff provisioning end-to-end implementation**

## Performance

- **Duration:** ~5 min
- **Completed:** 2026-04-27
- **Tasks:** 4/4

## Accomplishments
- `POST /admin/staff` creates staff (admin/physio) with validated payload
- `POST /admin/staff/reset-password` resets user password
- Passwords hashed via User model pre-save hook (bcrypt 10 rounds)
- AuditLog entries on both actions with actorUserId traceability
- RBAC protection enforced on both routes

## Files Modified
- `server/src/services/AdminService.js` - Full createStaff and resetPassword implementation with audit logging
- `server/src/controllers/admin.controller.js` - Error handling, actorUserId extraction
- `server/src/routes/admin.routes.js` - resetPassword route wired to controller

## API Responses
- `POST /admin/staff`: `{ id, phone, role }` (no password)
- `POST /admin/staff/reset-password`: `{ id, updated: true }` (no password)

## Decisions Made
- Pass `actorUserId` from `req.user._id` for audit trail (not from payload)
- Role validation: only 'admin' or 'physio' allowed
- Return consistent `{ id, ... }` format without sensitive data

## Deviations from Plan

None - all tasks executed as specified.

## Auth Gates

None - auth flow working via existing middleware.

## Known Stubs

None.

## Threat Flags

None - no new security surface introduced.

---
*Plan: 01-05*
*Phase: 01-auth-security-foundation*
*Completed: 2026-04-27*