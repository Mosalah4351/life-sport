---
status: testing
phase: 04-check-in-and-attendance
source:
  - .planning/phases/04-check-in-and-attendance/04-01-SUMMARY.md
  - .planning/phases/04-check-in-and-attendance/04-02-SUMMARY.md
  - .planning/phases/04-check-in-and-attendance/04-03-SUMMARY.md
  - .planning/phases/04-check-in-and-attendance/04-04-SUMMARY.md
started: "2026-04-28T15:48:30Z"
updated: "2026-04-28T15:48:30Z"
---

## Current Test
<!-- OVERWRITE each test - shows where we are -->

number: 1
name: Cold Start Smoke Test
expected: |
  Kill any running server/service. Clear ephemeral state (temp DBs, caches, lock files). Start the application from scratch. Server boots without errors, database connection is established, and the /api/checkins endpoint is reachable.
awaiting: user response

## Tests

### 1. Cold Start Smoke Test
expected: |
  Kill any running server/service. Clear ephemeral state (temp DBs, caches, lock files). Start the application from scratch. Server boots without errors, database connection is established, and the /api/checkins endpoint is reachable.
result: [pending]

### 2. QR Code Check-in
expected: |
  Login as receptionist. Navigate to Check-in. Grant camera permissions. Scan a patient QR code.
  The system should:
  1. Identify the patient.
  2. Decrement their balance by 1.
  3. Emit a `checkin.completed` event on the backend.
  4. Show a success card with the remaining balance.
result: [pending]

### 3. Manual Search Check-in
expected: |
  In the Check-in page, switch to Manual Search. Type a patient's name or phone. Select the patient and click Check-in.
  The system should:
  1. Record the check-in with the current user's ID (Receptionist audit).
  2. Decrement the balance.
  3. Show the success card.
result: [pending]

### 4. Session Limit Enforcement
expected: |
  Try to check in a patient with 0 sessions remaining. The system should block the check-in and show "Insufficient balance".
  Try to check in a patient who has already reached their daily limit (e.g., 1/day). The system should show an "Override Required" warning.
result: [pending]

### 5. 3-Second Auto-Reset
expected: |
  After a successful check-in, the Confirmation Card should display for exactly 3 seconds and then automatically dismiss, resetting the UI for the next patient.
result: [pending]

### 6. Offline Queueing
expected: |
  Disable network connection (Offline mode). Perform a check-in (Manual or QR).
  The UI should show "Check-in queued (Offline)".
  The request should be persisted in IndexedDB.
result: [pending]

### 7. Offline Sync & Resolution
expected: |
  Enable network connection. The system should automatically attempt to sync the queued check-in.
  If the check-in is valid, it should disappear from the queue and update the backend.
  If it fails (e.g., limit reached while offline), it should appear in the "Offline Sync Queue" page with a "Retry with Override" option.
result: [pending]

## Summary

total: 7
passed: 0
issues: 0
pending: 7
skipped: 0

## Gaps

[none yet]
