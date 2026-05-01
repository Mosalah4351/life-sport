---
status: testing
phase: 06-real-time-alerts-and-absence-detection
source: [06-01-SUMMARY.md, 06-02-SUMMARY.md, 06-03-SUMMARY.md, 06-04-SUMMARY.md, 06-05-SUMMARY.md, 06-06-SUMMARY.md]
started: 2026-04-30T01:25:00Z
updated: 2026-04-30T01:25:00Z
---

## Current Test
<!-- OVERWRITE each test - shows where we are -->

number: 5
name: Catchup Sync
expected: |
  Re-connecting or refreshing the page synchronizes previously active (unacknowledged) alerts from the server, causing them to be displayed again in the UI.
awaiting: 

## Tests

### 1. Cold Start Smoke Test
expected: Kill any running server/service. Clear ephemeral state (temp DBs, caches, lock files). Start the application from scratch. Server boots without errors, any seed/migration completes, and a primary query (health check, homepage load, or basic API call) returns live data.
result: passed

### 2. Dashboard Notification Bell & Badge
expected: User sees a bell icon in the top-nav with a red badge indicating the unread count when they log in or when new alerts arrive. Clicking the bell clears the badge.
result: passed

### 3. Real-Time Alert Toasts
expected: When an alert is triggered (e.g. absence detected via cron or low balance), an alert toast smoothly animates into view on the screen with the corresponding severity color.
result: passed

### 4. Alert Acknowledgment
expected: Clicking "Acknowledge" on an active alert toast successfully removes it from the screen and marks it as acknowledged on the backend (does not reappear on refresh).
result: passed

### 5. Catchup Sync
expected: Re-connecting or refreshing the page synchronizes previously active (unacknowledged) alerts from the server, causing them to be displayed again in the UI.
result: passed

## Summary

total: 5
passed: 5
issues: 0
pending: 0
skipped: 0

## Gaps

