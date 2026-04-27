---
wave: 1
depends_on: [01]
requirements_addressed: [AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05, AUTH-06, AUTH-07, AUTH-08, AUTH-09]
files_modified:
  - server/src/middleware/rbac.js
  - server/src/routes/admin.routes.js
  - server/src/controllers/admin.controller.js
  - server/src/services/AdminService.js
autonomous: true
---

# Plan 03: RBAC and Admin Provisioning

## Objective

Establish an RBAC middleware skeleton and admin provisioning endpoints. Provide an initial AdminService with createStaff and resetPassword capabilities to support Phase 1 governance and admin workflows.

## Tasks

### Task 1: RBAC middleware skeleton

<read_first>
- .planning/phases/01-auth-security-foundation/01-RESEARCH.md
- .planning/phases/01-auth-security-foundation/01-CONTEXT.md
- server/src/app.js
</read_first>

<action>
Create file `server/src/middleware/rbac.js` exporting a `guard` function:

```js
/**
 * RBAC guard factory
 * @param {string[]} allowedRoles
 */
function guard(allowedRoles = []) {
  return function (req, res, next) {
    const user = req.user;
    if (!user || !allowedRoles.includes(user.role)) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    next();
  };
}

module.exports = { guard };
```
</action>

<acceptance_criteria>
- File `server/src/middleware/rbac.js` exists
- Exports a `guard` function that returns an Express middleware
- When user role is not in `allowedRoles`, middleware responds with 403
- When allowed, calls `next()`
</acceptance_criteria>

### Task 2: Admin provisioning endpoints skeleton

<read_first>
- .planning/phases/01-auth-security-foundation/01-CONTEXT.md
- server/src/routes/admin.routes.js
- server/src/controllers/admin.controller.js
</read_first>

<action>
Create skeleton endpoints in `server/src/routes/admin.routes.js`:

```js
const express = require('express');
const router = express.Router();
const { createStaff } = require('../controllers/admin.controller');
const { guard } = require('../middleware/rbac');

// Admin can create staff accounts
router.post('/staff', guard(['admin']), createStaff);

// Admin can reset a user's password
router.post('/staff/reset-password', guard(['admin']), (req, res) => {
  // Placeholder; actual handler will be implemented in AdminService
  res.status(501).json({ error: 'Not implemented' });
});

module.exports = router;
```

Update note: Admin settings UI contracts to be modeled in Phase 1 UI design contracts.
```
</action>

<acceptance_criteria>
- File `server/src/routes/admin.routes.js` exists
- Route POST /staff is defined and protected by RBAC guard for 'admin'
- Route POST /staff/reset-password exists as placeholder for AdminService implementation
- File `server/src/controllers/admin.controller.js` exists with `createStaff` placeholder
- File `server/src/services/AdminService.js` exists with `createStaff` and `resetPassword` placeholders
</acceptance_criteria>

### Task 3: AdminService skeleton

<read_first>
- server/src/routes/admin.routes.js
- server/src/controllers/admin.controller.js
</read_first>

<action>
Create file `server/src/services/AdminService.js` with skeleton implementations:

```js
class AdminService {
  async createStaff(payload) {
    // TODO: Implement Admin staff creation via User model
    return { id: 'mock-admin-id', ...payload };
  }

  async resetPassword(userId, newPassword) {
    // TODO: Implement password reset flow with bcrypt
    return { userId, updated: true };
  }
}

module.exports = new AdminService();
```
</action>

<acceptance_criteria>
- File `server/src/services/AdminService.js` exists
- Exposes `createStaff` and `resetPassword` methods
</acceptance_criteria>

## Validation
- Ensure the RBAC middleware can be wired to routes guarding admin actions
- Review AdminService skeleton to align with the User model and audit logging plan
