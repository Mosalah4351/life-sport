---
wave: 1
depends_on: [01, 02, 03, 04]
requirements_addressed: [AUTH-05, AUTH-06, AUTH-07, AUTH-08, AUTH-09, NFR-SEC-01, NFR-SEC-06]
files_modified:
  - server/src/controllers/admin.controller.js
  - server/src/services/AdminService.js
  - server/src/routes/admin.routes.js
autonomous: true
---

# Plan 05: Admin Staff Provisioning API wiring

## Objective
Provide end-to-end admin staff provisioning capabilities: create staff accounts, reset passwords, and audit actions. Wire controllers to AdminService and guard routes with RBAC.

## Tasks

### Task 1: AdminController.createStaff endpoint
<read_first>
- .planning/phases/01-auth-security-foundation/01-RESEARCH.md
- .planning/phases/01-auth-security-foundation/03-PLAN.md
- server/src/controllers/admin.controller.js
- server/src/routes/admin.routes.js
</read_first>

<action>
Implement `createStaff` in `admin.controller.js` and wire to `AdminService.createStaff`.
```
async function createStaff(req, res) {
  const payload = req.body;
  // Validation would be added later; this is a placeholder
  const result = await require('../services/AdminService').createStaff(payload);
  res.status(201).json(result);
}
```
</action>

<acceptance_criteria>
- `POST /admin/staff` exists and is protected by RBAC guard for `admin`
- AdminController.createStaff delegations exist and call AdminService.createStaff
- AuditLog entries produced for staff creation (outline placeholder)
</acceptance_criteria>

### Task 2: AdminService.createStaff implementation (placeholder)
<read_first>
- server/src/services/AdminService.js
- server/src/models/User.js
</read_first>

<action>
Extend `AdminService.createStaff` to create a User with admin/physio roles:
```
async createStaff(payload) {
  // Minimal implementation stub
  const user = new User({
    phone: payload.phone,
    password: payload.password,
    role: payload.role || 'admin',
    active: true
  });
  await user.save();
  return { id: user._id.toString(), phone: user.phone, role: user.role };
}
```
</action>

<acceptance_criteria>
- File `server/src/services/AdminService.js` updated with `createStaff` implementation
- Uses User model to persist staff account
- Returns basic staff identity payload
</acceptance_criteria>

### Task 3: Admin password reset flow
<read_first>
- server/src/controllers/admin.controller.js
- server/src/services/AdminService.js
- .planning/phases/01-auth-security-foundation/01-RESEARCH.md
</read_first>

<action>
Add `resetPassword` to `AdminService` and `AdminController` to set a new password for a user (admin action):
```
async resetPassword(userId, newPassword) {
  const user = await User.findById(userId);
  if (!user) throw new Error('User not found');
  user.password = newPassword;
  await user.save();
  return { id: user._id.toString(), updated: true };
}
```
</action>

<acceptance_criteria>
- Admin password reset functionality exists and can be invoked by RBAC-protected route
- Password is hashed via User model pre-save hook (when using `save()`)
</acceptance_criteria>

### Task 4: Audit logging hook on admin actions
<read_first>
- .planning/phases/01-auth-security-foundation/01-CONTEXT.md
- server/src/models/AuditLog.js
</read_first>

<action>
Insert audit log entries in `AdminService` methods when staff is created or password reset occurs. Placeholder snippet:
```
await AuditLog.create({
  actionType: 'STAFF_ACCOUNT_CREATED',
  actorUserId: adminUserId,
  targetUserId: user._id,
  outcome: 'SUCCESS',
  metadata: { role: user.role }
});
```
</action>

<acceptance_criteria>
- AuditLog is created on staff creation and password reset actions
</acceptance_criteria>

## Validation
- Admin staff provisioning endpoints are wired and guarded by RBAC
- AdminService provides real createStaff and resetPassword facilities
- Audit logging hooks are present (even if placeholders for now)
