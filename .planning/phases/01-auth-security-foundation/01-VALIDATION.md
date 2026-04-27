---
phase: 1
slug: auth-security-foundation
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-04-27
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Jest + Supertest + MongoDB Memory Server |
| **Config file** | none — Wave 0 installs |
| **Quick run command** | `npm test -- auth` |
| **Full suite command** | `npm test` |
| **Estimated runtime** | ~120 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm test -- auth`
- **After every plan wave:** Run `npm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 120 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 1-01-01 | 01 | 1 | AUTH-01, AUTH-02, AUTH-03, AUTH-04 | T-1-01 | Auth flow validates phone/password, issues tokens, rotates refresh, and enforces lockout | integration | `npm test -- auth.flow` | ❌ W0 | ⬜ pending |
| 1-01-02 | 01 | 1 | AUTH-09, NFR-SEC-05 | T-1-02 | Protected routes deny by default and allow only explicit roles | integration | `npm test -- rbac.guard` | ❌ W0 | ⬜ pending |
| 1-01-03 | 01 | 1 | AUTH-06, AUTH-07, AUTH-08 | T-1-03 | Admin-only staff/patient credential lifecycle and reset behavior | integration | `npm test -- admin.users` | ❌ W0 | ⬜ pending |
| 1-01-04 | 01 | 1 | NFR-SEC-01 | T-1-04 | Password hashes use bcrypt and compare safely | unit | `npm test -- AuthService.password` | ❌ W0 | ⬜ pending |
| 1-01-05 | 01 | 1 | NFR-SEC-06 | T-1-05 | Admin-sensitive actions emit structured audit logs | integration | `npm test -- audit.admin-actions` | ❌ W0 | ⬜ pending |
| 1-01-06 | 01 | 1 | NFR-SEC-07 | T-1-06 | Helmet/sanitize/rate-limit protections active in middleware chain | integration | `npm test -- security.middleware` | ❌ W0 | ⬜ pending |
| 1-01-07 | 01 | 1 | NFR-SCALE-03 | T-1-07 | `branch_id` reserved in Patient model contract | unit | `npm test -- patient.model.branch-id` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `server/package.json` — test scripts and command contract
- [ ] `tests/integration/auth.flow.test.js` — AUTH-01/02/03/04/09
- [ ] `tests/unit/AuthService.test.js` — NFR-SEC-01
- [ ] `tests/integration/admin-authz.test.js` — AUTH-06/07/08 + NFR-SEC-05
- [ ] `tests/integration/security-middleware.test.js` — NFR-SEC-07
- [ ] `tests/integration/audit-log.test.js` — NFR-SEC-06
- [ ] `npm install -D jest supertest mongodb-memory-server`

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Role-specific redirect UX after login | AUTH-05 | Frontend routing layer not in this repo state yet | Verify returned role claim contract; confirm redirect in later UI phase against API behavior |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 120s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending