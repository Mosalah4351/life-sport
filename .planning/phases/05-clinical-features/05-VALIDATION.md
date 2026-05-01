---
phase: 5
slug: clinical-features
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-04-28
---

# Phase 5 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest 29.7.0 |
| **Config file** | none — use project defaults |
| **Quick run command** | `npm --prefix server run test:unit -- --runInBand ClinicalService` |
| **Full suite command** | `npm --prefix server test` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm --prefix server run test:unit -- --runInBand ClinicalService` (for backend tasks) or component tests (for frontend tasks)
- **After every plan wave:** Run `npm --prefix server test` (backend) or `npm --prefix client test` (frontend)
- **Before /gsd-verify-work:** Full suite must be green
- **Max feedback latency:** 20 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 05-01-01 | 01 | 1 | CLN-01, TRT-01, TRT-02 | T-05-02 | Enforce treatment integer duration and custom modality | unit | `npm --prefix server run test:unit -- --runInBand ClinicalService` | ❌ W0 | ⬜ pending |
| 05-01-02 | 01 | 1 | CLN-01, CLN-04, DOC-01 | T-05-01 | RBAC guard admin/physio for management endpoints | unit | `npm --prefix server run test:unit -- --runInBand ClinicalService` | ❌ W0 | ⬜ pending |
| 05-02-01 | 02 | 2 | CLN-02, DOC-05, TRT-03 | T-05-07 | Aggregated modal payload contains three ordered sections | integration | `npm --prefix server run test:integration -- --runInBand clinical.routes` | ❌ W0 | ⬜ pending |
| 05-02-02 | 02 | 2 | DOC-02, DOC-03, DOC-04 | T-05-06 | Server-enforced doctor-note blocking gate | integration | `npm --prefix server run test:integration -- --runInBand clinical.routes` | ❌ W0 | ⬜ pending |
| 05-03-01 | 03 | 3 | CLN-01, DOC-01, TRT-01 | T-05-11 | Patient profile tabs handle CRUD and replacement | unit | `npm --prefix client test -- --runInBand PatientClinicalTabs` | ❌ W0 | ⬜ pending |
| 05-03-02 | 03 | 3 | CLN-02, DOC-03, DOC-05 | T-05-09 | Modal auto-opens and blocks proceed with unread doc notes | unit | `npm --prefix client test -- --runInBand CheckinClinicalModal` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `server/tests/unit/ClinicalService.test.js` — stubs for CLN-01/04, TRT-01/02
- [ ] `server/tests/integration/clinical.routes.test.js` — stubs for DOC-01..05 and RBAC
- [ ] `server/tests/fixtures/patientClinicalFactory.js` — shared fixtures for clinical data
- [ ] `client/src/components/clinical/__tests__/CheckinClinicalModal.test.jsx` — stubs for modal behavior

*If none: "Existing infrastructure covers all phase requirements."*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| RTL/LTR layout toggle | I18N-01 | Visual orientation check | Change language to Arabic, verify clinical modal sections and profile tabs align correctly RTL. |
| QR scan post-checkin flow | CHK-01 | Hardware/Camera dependency | Perform a real QR check-in, verify clinical modal auto-opens immediately after success. |

*If none: "All phase behaviors have automated verification."*

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [x] Feedback latency < 20s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** pending 2026-04-28
