---
phase: 4
slug: check-in-and-attendance
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-28
---

# Phase 4 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest 29.7.x |
| **Config file** | `server/jest.config.js` / `client/jest.config.js` |
| **Quick run command** | `npm test -- -t "Phase 4"` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm test server/tests/unit/services/CheckinService.test.js` (or relevant file)
- **After every plan wave:** Run `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 20 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 04-01-01 | 01 | 1 | CHK-07 | T-04-01 | Role extended correctly in model | unit | `npm test server/tests/unit/models/User.test.js` | ✅ | ⬜ pending |
| 04-02-01 | 02 | 2 | CHK-01 | T-04-02 | Atomic decrement prevents race | unit | `npm test server/tests/unit/services/CheckinService.test.js` | ❌ W0 | ⬜ pending |
| 04-02-03 | 02 | 2 | CHK-08 | T-04-03 | Cairo boundary correctly calculated | unit | `npm test server/tests/unit/services/CheckinService.test.js` | ❌ W0 | ⬜ pending |
| 04-03-01 | 03 | 3 | CHK-03 | — | Dexie table correctly initialized | unit | `npm test client/src/services/__tests__/offlineQueue.test.js` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `server/tests/unit/services/CheckinService.test.js` — stubs for atomic decrement and Cairo boundaries
- [ ] `server/tests/unit/models/Attendance.test.js` — schema validation stubs
- [ ] `client/src/services/__tests__/offlineQueue.test.js` — Dexie integration stubs
- [ ] `npm install dexie@4 date-fns-tz` — core dependencies for Phase 4

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| QR Camera Access | CHK-01 | Hardware dep | Open /checkins on Safari iOS, verify camera permission prompt and viewfinder. |
| QR Scanning | CHK-01 | Hardware dep | Scan a valid patient QR code, verify confirmation card appears. |
| Offline Toast | CHK-03 | Network dep | Turn off WiFi, perform check-in, verify "Queued" badge appears. |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 20s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
