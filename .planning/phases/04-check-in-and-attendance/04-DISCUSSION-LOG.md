# Phase 4: Check-in & Attendance - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-28
**Phase:** 04-check-in-and-attendance
**Areas discussed:** Role & permissions, Block vs warn rules, Check-in page layout, Atomic decrement & limits, Offline queue, Attendance schema, EventBus scope, Manual search UX

---

## Doc conflicts surfaced before discussion

1. "Receptionist" in REQUIREMENTS.md vs Phase 1 D-09 "Admin + Physio only" — resolved in Area 1.
2. CHK-05 "block on limit" vs CHK-08 "warn-but-allow on daily limit" vs PAT-11 "warn on on-hold" — resolved in Area 2.

---

## Role & permissions

| Option | Description | Selected |
|--------|-------------|----------|
| Admin performs check-ins (no new role) | Map all "Receptionist" refs to admin. Simplest, no schema change. | |
| Add 'receptionist' role now | Extend User.role enum. Receptionist can only check in. | ✓ |
| Both admin AND physio can check in | Any staff can check in. | |

**User's choice:** Add 'receptionist' role now
**Notes:** Extends Phase 1 D-09. Receptionist permissions limited to check-in only (no patient/company CRUD). Admin retains all permissions.

---

## Block vs warn rules

| Option | Description | Selected |
|--------|-------------|----------|
| Block: balance=0 only. Warn: limits + on-hold | Most permissive. Matches CHK-08 + PAT-11 literally. | ✓ |
| Block: balance=0 + weekly + monthly. Warn: daily + on-hold | Daily soft, week/month hard. | |
| Block: balance=0 + ALL limits. Warn: on-hold only | Strictest. | |
| Block: balance=0 + on-hold. Warn: all limits | Inverts PAT-11. | |

**User's choice:** Recommended (option 1)
**Notes:** User issued standing instruction: "choose your recommendation and also for all future questions when you give me options tag one as recommended". Recorded as D-J in CONTEXT.md.

---

## Check-in page layout

| Option | Description | Selected |
|--------|-------------|----------|
| Single page, scanner top + manual search below | One /checkins route. Always-on viewfinder + typeahead below. (Recommended) | ✓ |
| Tabs: Scan / Manual | Adds a click. | |
| Two routes: /checkins/scan and /checkins/manual | Most friction. | |
| Click-to-start scanner, manual default | Inverts intended flow. | |

**User's choice:** Recommended (option 1)
**Notes:** Confirmation card auto-dismisses after 3s. Block/warn states render as a Modal requiring acknowledgment.

---

## Atomic decrement & limits

| Option | Description | Selected |
|--------|-------------|----------|
| Validate counts → conditional findOneAndUpdate | $inc with conditional filter, retry once on race. (Recommended) | ✓ |
| Mongo transaction wrapping count + decrement + insert | Strongest, but heavier. | |
| Optimistic with version field | More moving parts. | |

**User's choice:** Recommended (option 1)
**Notes:** Day boundary = Africa/Cairo via date-fns-tz. Indexes: {patientId, dayKey} and {patientId, timestamp:-1}. Attendance insert after decrement.

---

## Offline queue (IndexedDB)

| Option | Description | Selected |
|--------|-------------|----------|
| dexie + service worker, optimistic UI | dexie@4, queue table, online-event sync. (Recommended) | ✓ |
| Plain IndexedDB | Hand-rolled. | |
| idb (1KB) | Tiny but no schema helpers. | |
| localStorage fallback | Synchronous + 5MB limit. | |

**User's choice:** Recommended (option 1)
**Notes:** No service worker in Phase 4 (foreground sync only). Conflict UX: failed-sync banner + /checkins/queue resolution page.

---

## Attendance schema

| Option | Description | Selected |
|--------|-------------|----------|
| Full schema with audit + future-ABS hooks | All fields incl. checkedInBy, overrideReason, excusedAbsence, dayKey. (Recommended) | ✓ |
| Minimal: patientId + timestamp + method | Just CHK-04. Forces re-migration. | |
| Full schema but no dayKey | Slower count queries. | |

**User's choice:** Recommended (option 1)
**Notes:** excusedAbsence reserved (no UI Phase 4). Compound indexes: {patientId, dayKey} and {patientId, timestamp:-1}. timestamp:-1 single index for dashboard.

---

## EventBus scope

| Option | Description | Selected |
|--------|-------------|----------|
| Stub now, full implementation in Phase 6 | EventEmitter singleton, emit only. (Recommended) | ✓ |
| Build full Observer pattern | Overkill with no consumers. | |
| Defer entirely | Risks Phase 6 refactor of CheckinService. | |

**User's choice:** Recommended (option 1)
**Notes:** User asked for clarification ("only focus on discussing phase 4") — confirmed no code was modified, only CONTEXT.md was being drafted in memory. Continued with recommended option per standing instruction.

---

## Manual search UX

| Option | Description | Selected |
|--------|-------------|----------|
| Inline debounced typeahead below scanner | 300ms debounce, reuses GET /api/patients?search=. (Recommended) | ✓ |
| Modal triggered from button | Adds a click. | |
| Dedicated /checkins/manual route | More friction. | |

**User's choice:** Recommended (option 1)
**Notes:** No new endpoint needed — existing PatientService.listPatients({search}) already searches name + phone.

---

## Receptionist's Discretion (deferred to research/planning)

- QR scanner library choice (html5-qrcode vs @zxing/browser given Safari concern in STATE.md)
- Exact debounce values within "feels responsive" range
- Modal copy and Badge text translation keys
- Override-reason preset list contents

## Deferred Ideas

- Service worker for true background sync (Phase 8 candidate)
- Excused absence UI (Phase 6, ABS-05)
- Real-time check-in push to dashboards (Phase 6, RTL-01..03)
- Clinical note / doctor-visit popup on check-in (Phase 5, CLN-02, DOC-02)
- Absence detection cron (Phase 6)
- Today's check-ins on dashboard (Phase 7, DASH-01)
- Portal attendance history (Phase 7, PRTL-03)
- Formal NFR-SEC-03 / NFR-SEC-04 sign-off (Phase 8)
