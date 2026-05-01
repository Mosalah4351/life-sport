---
phase: 7
slug: dashboard-and-patient-portal
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-05-01
---

# Phase 7 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest 29.x / Supertest 7.x |
| **Config file** | jest.config.js |
| **Quick run command** | `npm test -- -t "Dashboard"` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm test -- -t "Dashboard"`
- **After every plan wave:** Run `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 07-01-01 | 01 | 1 | DASH-01..05 | T-07-01 | Role checks (admin only) | integration | `npm test server/tests/dashboard.test.js` | ❌ W0 | ⬜ pending |
| 07-01-02 | 01 | 1 | PRTL-01..07 | T-07-02 | Identity isolation (req.user.id) | integration | `npm test server/tests/portal.test.js` | ❌ W0 | ⬜ pending |
| 07-02-01 | 02 | 2 | DASH-01..05 | — | RTK Query cache initialized | unit | `npm test client/src/store/api/dashboardApi.test.js` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `server/tests/dashboard.test.js` — stubs for DASH-01..05
- [ ] `server/tests/portal.test.js` — stubs for PRTL-01..07
- [ ] `client/src/store/api/dashboardApi.test.js` — RTK Query endpoint stubs

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Responsive Layout Stacking | RESP-01 | Visual layout check | Resize browser to 375px, verify sections stack vertically. |
| Socket Cache Patching | DASH-01 | Real-time behavior | Open dashboard, trigger check-in from another tab, verify UI updates without refetch. |
| RTL Layout Toggle | I18N-03 | Visual layout check | Toggle language to Arabic, verify dir="rtl" and layout flip. |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 15s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
