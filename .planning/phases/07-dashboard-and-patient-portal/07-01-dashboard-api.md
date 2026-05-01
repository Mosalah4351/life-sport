---
wave: 1
depends_on: []
files_modified:
  - server/src/controllers/dashboardController.js
  - server/src/controllers/patientPortalController.js
  - server/src/routes/dashboardRoutes.js
  - server/src/routes/patientPortalRoutes.js
  - server/src/app.js
autonomous: true
---

# Plan: Phase 7 Backend - Dashboard & Patient Portal APIs

<threat_model>
| Threat ID | Component | Vulnerability | Mitigation | Severity |
|-----------|-----------|---------------|------------|----------|
| T-07-01 | Dashboard | Unauthorized role access | Enforce `restrictTo('admin')` middleware on the unified dashboard endpoint. | High |
| T-07-02 | Portal | Cross-patient data exposure | Strictly use `req.user.id` from JWT; reject patient ID in query/params for portal endpoints. | High |
| T-07-03 | Aggregation | NoSQL injection in aggregate | Sanitize inputs if any dynamic filters are added; currently using fixed date ranges. | Medium |
</threat_model>

This plan implements the backend foundation for the unified Admin Dashboard and the read-only Patient Portal. It focuses on high-performance data aggregation and secure data isolation.

## Tasks

<task>
<read_first>
- server/src/controllers/dashboardController.js (if exists)
- server/src/models/Attendance.js
- server/src/models/Patient.js
- server/src/models/Alert.js
- server/src/models/Company.js
</read_first>
<action>
Create `server/src/controllers/dashboardController.js` with `getAdminDashboard`.
Implement logic to fetch today's check-ins (Cairo time), active alerts, zero-balance patients, and monthly billing aggregation.
Use `Promise.all` for concurrency.
The billing aggregation must:
1. Match companies.
2. Lookup active contracts.
3. Match check-ins within the current month.
4. Sum up totals.
</action>
<acceptance_criteria>
- `server/src/controllers/dashboardController.js` exists and exports `getAdminDashboard`.
- `getAdminDashboard` uses `moment-timezone` to calculate Cairo start of day.
- `getAdminDashboard` returns JSON with `checkIns`, `alerts`, `zeroBalance`, and `billingSummary`.
- Billing aggregation uses MongoDB aggregation pipeline (`$lookup`, `$match`, `$group`).
</acceptance_criteria>
</task>

<task>
<read_first>
- server/src/controllers/patientPortalController.js (if exists)
- server/src/middleware/authMiddleware.js
</read_first>
<action>
Create `server/src/controllers/patientPortalController.js` with `getPortalData`.
This endpoint MUST use `req.user.id` from the JWT token and should NOT accept a `patientId` parameter.
Fetch:
1. Patient profile (populated).
2. Recent attendance (limit 20).
3. Active clinical notes (only non-deactivated).
4. Unread doctor visit notes.
</action>
<acceptance_criteria>
- `server/src/controllers/patientPortalController.js` exists and exports `getPortalData`.
- `getPortalData` strictly uses `req.user.id`.
- Returns profile, attendance history, treatment program, and doctor notes.
</acceptance_criteria>
</task>

<task>
<read_first>
- server/src/routes/dashboardRoutes.js (if exists)
- server/src/routes/patientPortalRoutes.js (if exists)
- server/src/app.js
</read_first>
<action>
Create `server/src/routes/dashboardRoutes.js` and `server/src/routes/patientPortalRoutes.js`.
Register them in `server/src/app.js`.
- `GET /api/dashboard` (Admin role only)
- `GET /api/portal/me` (Patient role only)
</action>
<acceptance_criteria>
- `server/src/routes/dashboardRoutes.js` exists and uses `getAdminDashboard`.
- `server/src/routes/patientPortalRoutes.js` exists and uses `getPortalData`.
- `server/src/app.js` contains `app.use('/api/dashboard', ...)` and `app.use('/api/portal', ...)`.
- Route protection middleware (`protect`, `restrictTo('admin')`) is applied correctly.
</acceptance_criteria>
</task>

## Verification

### Automated Tests
- Run `npm test` (if integration tests exist for routes).
- Use a script to verify the endpoints return 401/403 for incorrect roles.

### Manual Verification
1. Log in as Admin.
2. `GET /api/dashboard` should return unified data including billing.
3. Log in as Patient.
4. `GET /api/portal/me` should return current patient's data.
5. Attempt `GET /api/dashboard` as Patient (should fail 403).
