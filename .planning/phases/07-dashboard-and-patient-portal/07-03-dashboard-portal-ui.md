---
wave: 3
depends_on:
  - 07-02-rtk-query-integration.md
files_modified:
  - client/src/pages/AdminDashboard.jsx
  - client/src/pages/PatientPortal.jsx
  - client/src/App.jsx
  - client/src/components/dashboard/AlertsSection.jsx
  - client/src/components/dashboard/CheckInsSection.jsx
  - client/src/components/dashboard/BillingSection.jsx
autonomous: true
---

# Plan: Phase 7 UI - Operational Command Center

<threat_model>
| Threat ID | Component | Vulnerability | Mitigation | Severity |
|-----------|-----------|---------------|------------|----------|
| T-07-06 | Routing | Client-side role bypass | Use `ProtectedSubRoute` or similar to redirect unauthorized roles even if they guess the URL. | High |
</threat_model>

This plan builds the user interfaces for the Admin Dashboard and Patient Portal using the Priority Stack and Unified Scrolling Feed patterns.

## Tasks

<task>
<read_first>
- client/src/pages/AdminDashboard.jsx (if exists)
- client/src/store/api/dashboardApi.js
- .planning/phases/07-dashboard-and-patient-portal/07-UI-SPEC.md
</read_first>
<action>
Implement `client/src/pages/AdminDashboard.jsx`.
Use a single-column layout with sections:
1. Active Alerts (Absence, Low Balance, Clinical).
2. Zero Balance Patients.
3. Today's Check-ins.
4. Monthly Billing Summary (per company).
Apply Tailwind spacing and colors from UI-SPEC.
</action>
<acceptance_criteria>
- `AdminDashboard.jsx` displays all 4 required data sections.
- Responsive design: sections stack vertically on mobile.
- Uses `dashboardApi.useGetAdminDashboardQuery()`.
- Alerts are highlighted with the correct status colors (Destructive/Warning).
</acceptance_criteria>
</task>

<task>
<read_first>
- client/src/pages/PatientPortal.jsx (if exists)
- client/src/store/api/dashboardApi.js
</read_first>
<action>
Implement `client/src/pages/PatientPortal.jsx`.
Use a unified scrolling feed layout:
1. Profile & Balance Card (Remaining sessions).
2. Active Treatment Program Card.
3. Unread Doctor Visit Notes (Banner).
4. Recent Attendance History Card.
Apply bilingual support (RTL/LTR).
</action>
<acceptance_criteria>
- `PatientPortal.jsx` displays balance, treatment, notes, and attendance.
- Layout is mobile-optimized (vertical stack).
- Patient can only see their own data.
</acceptance_criteria>
</task>

<task>
<read_first>
- client/src/App.jsx
</read_first>
<action>
Add routes for Admin Dashboard and Patient Portal in `client/src/App.jsx`.
Ensure `App.jsx` redirects authenticated users to their respective dashboards based on role.
- Admin → `/admin/dashboard`
- Patient → `/portal`
</action>
<acceptance_criteria>
- Routing is updated.
- Role-based redirection is active after login.
</acceptance_criteria>
</task>

## Verification

### Manual Verification
1. Login as Admin: Dashboard should load within 2 seconds.
2. Verify all sections populate with data.
3. Toggle language: Layout should flip and text should translate.
4. Login as Patient: Portal should show profile, balance, and history.
5. Verify security: A patient cannot access `/admin/dashboard` (redirects to `/portal` or shows error).
