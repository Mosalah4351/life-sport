---
status: complete
phase: 07-dashboard-and-patient-portal
source: 
  - 07-01-SUMMARY.md
  - 07-02-SUMMARY.md
  - 07-03-SUMMARY.md
started: 2026-05-01T17:35:00Z
updated: 2026-05-01T20:25:00Z
---

## Current Test

number: 9
name: Visit History Feed
expected: |
  The "Visit History" section should show a vertical list of past dates and times when the patient checked in, using a mobile-friendly card layout.
awaiting: none

## Tests

### 1. Cold Start Smoke Test
expected: |
  Kill any running server/service. Start the application from scratch (npm run dev in both client and server). Server boots without errors. Navigate to the app. A primary query (dashboard load) returns live data or at least loads the UI structure without crashing.
result: [PASSED]

### 2. Role-Based Landing
expected: |
  Login as an Admin/Receptionist -> Should land on "Operational Command Center".
  Login as a Patient -> Should land on "Patient Portal" with profile header.
result: [PASSED]

### 3. Admin KPI Metrics
expected: |
  On the Admin Dashboard, 4 cards should be visible: Today's Check-ins, Active Alerts, Refill Required, and Monthly Revenue. Each should display a numeric value (or 0 if no data) rather than an error.
result: [PASSED]

### 4. Company Revenue Breakdown
expected: |
  In the "Revenue by Company" section, you should see bars representing different companies (e.g., Al Ahly, Private). The bars should reflect the total revenue based on price-per-session in their respective contracts.
result: [PASSED]

### 5. Live Activity Feed
expected: |
  The "Recent Activity" section on the dashboard should list the most recent check-ins with patient names and timestamps.
result: [PASSED]

### 6. Live Cache Patching (Real-time)
expected: |
  While looking at the Admin Dashboard, perform a check-in in another tab (or simulate one). The dashboard should update the "Recent Activity" list and "Today's Check-ins" count INSTANTLY without manual refresh.
result: [PASSED]

### 7. Patient Portal Profile & Balance
expected: |
  On the Patient Portal, the header should show the patient's name and a large "Remaining Sessions" count (e.g., 8).
result: [PASSED]

### 8. Health Reminders & Alerts
expected: |
  If a patient has active clinical notes (e.g., "Cardiac Patient") or unread doctor visits, high-visibility alerts (red/amber cards) should appear at the top of their feed.
result: [PASSED]

### 9. Visit History Feed
expected: |
  The "Visit History" section should show a vertical list of past dates and times when the patient checked in, using a mobile-friendly card layout.
result: [PASSED]

## Summary

total: 9
passed: 9
issues: 0
pending: 0
skipped: 0

## Gaps

[none yet]
