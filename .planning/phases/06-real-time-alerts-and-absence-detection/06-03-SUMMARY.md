---
phase: 06-real-time-alerts-and-absence-detection
plan: 03
subsystem: backend
tags: [cron, twilio, absence, scheduling]
requires: [06-02-SUMMARY.md]
provides: [AbsenceDetectionService, SmsService]
affects: [server/index.js]
key-files:
  created:
    - server/src/services/AbsenceService.js
    - server/src/services/SmsService.js
    - server/src/jobs/absenceDetection.js
  modified:
    - server/index.js
requirements-completed: [ABS-01, ABS-03, ABS-05]
duration: 15 min
completed: 2026-04-30T01:10:00Z
---

# Phase 06 Plan 03: Absence Detection Service & Twilio Integration Summary

Implemented a node-cron job scheduled for 8:00 PM Africa/Cairo time to detect consecutive absences. It analyzes patient weekly schedules, cross-references attendances, handles deductions, and uses the Twilio SDK to dispatch SMS warnings with fallback metadata tracking.

## Deviations from Plan

- `AbsenceService.js` incorporates direct call to `SmsService` instead of an event-driven `smsListener.js` for simplicity and precise metadata assignment (to record SMS failure metadata accurately on the alert).

## Key Decisions

- Implemented `SmsService` with E.164 Egypt number formatter (`+201x...`).
- Wrapped `client.messages.create` with `SMS_ENABLED` toggle.
- Added deduplication logic for SMS dispatch: avoids re-spamming if the SMS was successfully sent within the last 3 days.

## Issues Encountered

None.

## Next Phase Readiness

Ready for 06-04-PLAN.md (Frontend Redux/Socket Middleware & Vite Proxy).
