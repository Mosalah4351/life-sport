# Phase 4: Check-in & Attendance - Context

**Gathered:** 2026-04-28
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 4 delivers the daily check-in workflow that the clinic depends on. Reception staff scans a patient's QR code (or manually searches by name/phone) on a single `/checkins` page; the system atomically decrements `sessionBalance`, enforces admin-defined daily/weekly/monthly limits, blocks check-in when balance is zero, warns (allowing override) when limits or on-hold status would otherwise prevent service, persists every check-in to a new `Attendance` collection, audits manual and override actions, and queues check-ins to IndexedDB when offline so the workflow never stops.

Phase 4 also stubs the EventBus that Phase 6 will hook into for real-time alerts and clinical-note popups.

**In scope (this phase):** CHK-01 through CHK-10, NFR-SEC-03 (HTTPS), NFR-SEC-04 (encryption at rest), and a User-role-enum extension to add `receptionist`.

**Explicitly out of scope (later phases):**
- Socket.IO real-time push (Phase 6, RTL-01..03)
- Clinical note popups on check-in (Phase 5, CLN-02)
- Doctor visit note unread banner (Phase 5, DOC-02)
- Absence detection cron (Phase 6, ABS-01..06)
- Excused-absence flag UX — field reserved on Attendance, no UI yet (Phase 6, ABS-05)

</domain>

<decisions>
## Implementation Decisions

### A — Roles & permissions
- **D-01:** Add `receptionist` to `User.role` enum (currently `['admin','physio','patient']` → `['admin','physio','receptionist','patient']`). Admin can create receptionist accounts via the existing AdminService pattern. Receptionist permissions: perform check-ins only — no patient/company/contract CRUD, no balance top-up, no status change. Admin can also perform check-ins (they hold strictly more permissions). Physio cannot check in (clinical role only).
- **D-01a:** This extends Phase 1 D-09 (admin+physio only). REQUIREMENTS.md "Receptionist" references resolve to the new role. RBAC middleware on `/api/checkins` allows `['admin','receptionist']`.

### B — Block vs warn rules
- **D-02:** Hard-block check-in **only** when `sessionBalance == 0`. The following are warn-but-allow with admin confirmation:
  - Daily limit reached (CHK-08)
  - Weekly limit reached
  - Monthly limit reached
  - Patient status is `on_hold` (PAT-11)
- **D-02a:** Each warn-override creates an `AuditLog` entry (action: `checkin.override`, payload includes `overrideReason`, the breached condition, and the targetPatientId). Reuses Phase 1 audit infrastructure (NFR-SEC-06).
- **D-02b:** Block-state response shape: `{blocked: true, reason: 'zero_balance'}`. Warn-state response shape: `{warn: true, conditions: ['daily_limit'|'weekly_limit'|'monthly_limit'|'on_hold', ...]}` — frontend opens an override modal listing all conditions; admin types/selects an `overrideReason` to proceed.

### C — Check-in page layout
- **D-03:** Single page at `/checkins`. QR viewfinder auto-starts on mount (top of page), debounced manual search input (with typeahead results) below it. Successful check-in shows an inline confirmation card (patient name + new balance + Badge for any post-check-in alert) for 3 seconds, then the page resets to scanning mode. Block/warn states render as a Modal that requires admin acknowledgment (and `overrideReason` for warn) before proceeding.
- **D-03a:** Nav: add "Check-in" link to top-bar between "Patients" and "Companies", visible to admin + receptionist roles only.

### D — Atomic decrement & limits
- **D-04:** Atomic algorithm in `CheckinService.checkIn(patientId, method, actorId, override?)`:
  1. Load patient. Compute Africa/Cairo `dayKey` (YYYY-MM-DD), `weekStart`, `monthStart` using `date-fns-tz` `zonedTimeToUtc`/`format`.
  2. Count today's, this week's, this month's attendance for the patient using indexes on `{patientId, dayKey}` and `{patientId, timestamp}`.
  3. Evaluate block/warn conditions per D-02. If `blocked` and no override path applies → return `{blocked, reason}`.
  4. If `warn` and no `override` flag from the request → return `{warn, conditions}`. Frontend prompts admin → re-submits with `override.reason`.
  5. Decrement: `Patient.findOneAndUpdate({_id, sessionBalance: {$gt: 0}}, {$inc: {sessionBalance: -1}}, {new: true})`. If `null` returned (raced to zero) → re-evaluate once and return appropriate block.
  6. Insert `Attendance` doc (D-06).
  7. If override was used → write AuditLog entry (D-02a).
  8. Emit `eventBus.emit('checkin.completed', {patientId, attendanceId, method})` (D-07).
  9. Return `{success, patient: {...balanceAlert via _formatPatient}, attendance}`.
- **D-04a:** Day/week/month boundary timezone is **Africa/Cairo** (not server local, not UTC). Locked here so absence detection (Phase 6) uses the same boundary.
- **D-04b:** No Mongo transaction needed — the conditional `findOneAndUpdate` is the atomic primitive. Attendance insert after decrement is acceptable (we never lose money / never double-decrement; worst case is a successful decrement with a failed Attendance insert, which is observable and recoverable via reconciliation script if it ever happens).

### E — Offline queue (IndexedDB)
- **D-05:** Use **`dexie@4`** (~6KB gz, Promise-friendly IndexedDB wrapper). Schema: a single `pendingCheckins` table with auto-incrementing `id`, plus columns: `patientId`, `scannedAt` (ISO timestamp), `method` ('qr' | 'manual'), `syncStatus` ('pending' | 'failed'), `lastError` (String, null).
- **D-05a:** Submit-while-offline behavior: detect `!navigator.onLine`, write to queue, render optimistic confirmation card with a "queued — will sync" Badge. Do NOT decrement local UI balance for queued entries (we don't trust the local view; server is source of truth on sync).
- **D-05b:** Sync triggers: (1) `window.addEventListener('online', sync)`, (2) on app mount in the check-in page if any `pending` rows exist. Sync POSTs each queued check-in sequentially (not parallel — preserves chronological order; balance counts depend on order).
- **D-05c:** Conflict UX: if server returns `blocked` (balance went to 0) or `warn` (limit exceeded) on sync, mark the row `syncStatus: 'failed'` with `lastError`. A non-blocking banner appears at the top of `/checkins`: "N queued check-ins failed to sync — Resolve". Clicking opens `/checkins/queue` listing the failed rows with patient name, scanned time, error reason, and per-row actions: **Retry with override** (opens override modal — only if reason is a warn condition), **Discard** (deletes the queued row), **View patient** (navigates to profile).
- **D-05d:** No service worker in Phase 4. Foreground sync only. Service worker is deferred — page must be open to sync.

### F — Attendance schema
- **D-06:** New model `server/src/models/Attendance.js`:
  - `patientId` — `ObjectId`, ref `Patient`, required, indexed
  - `timestamp` — `Date`, required, default `Date.now`
  - `method` — `String`, enum `['qr','manual']`, required
  - `checkedInBy` — `ObjectId`, ref `User`, required (CHK-07: always populated; for QR check-ins, this is the authenticated admin/receptionist running the scanner)
  - `overrideReason` — `String`, default `null`
  - `excusedAbsence` — `Boolean`, default `false` (reserved field for ABS-05; no UI in Phase 4)
  - `dayKey` — `String` ('YYYY-MM-DD' Africa/Cairo), required, indexed (computed in service before insert)
  - `timestamps: true` (createdAt/updatedAt)
- **D-06a:** Indexes:
  - `{patientId: 1, dayKey: 1}` — daily count queries
  - `{patientId: 1, timestamp: -1}` — patient history (Phase 7 portal will reuse)
  - `{timestamp: -1}` — admin dashboard "today's check-ins" query (Phase 7)
- **D-06b:** Manual-check-in audit per CHK-07 is satisfied by `method='manual'` + `checkedInBy` field. No separate AuditLog entry is required for vanilla manual check-ins — only overrides write to AuditLog (D-02a).

### G — EventBus
- **D-07:** Create `server/src/events/eventBus.js` as a Node `EventEmitter` singleton (`module.exports = new EventEmitter()`). `CheckinService` emits `'checkin.completed'` with payload `{patientId, attendanceId, method, timestamp}`.
- **D-07a:** No subscribers in Phase 4. Phase 6 (RTL-01..03) wires listeners for Socket.IO push; Phase 5 (CLN-02, DOC-02) wires listeners for clinical/doctor-note popup triggers. CheckinService never imports socket code (RTL-03 satisfied today).

### H — Manual search UX
- **D-08:** Inline debounced typeahead under the scanner. 300ms debounce. Reuses existing `GET /api/patients?search=` (already searches name + phone, returns `_formatPatient` shape with `balanceAlert`). Result list renders as cards with: name, phone (`dir="ltr"`), status Badge, balance Badge. Click a card → confirms manual check-in via `POST /api/checkins` with `method='manual'`, `patientId`. Server sets `checkedInBy = req.user._id`.

### I — Receptionist's Discretion
- Specific QR scanner library: research will recommend (likely `html5-qrcode` per STACK.md, but Safari compatibility is flagged in STATE.md blockers — researcher to verify or propose alternative like `@zxing/browser`).
- Exact debounce values within "feels responsive" (300ms is the starting point).
- Modal copy and Badge text strings — translation keys to be added to `ar.json` + `en.json`.
- Override modal's "common reasons" preset list (e.g., "Doctor approval", "Patient running late from yesterday") — UX detail.

### J — Standing instruction (user)
- For all option lists in this discussion (and going forward), one option is tagged "(Recommended)" and is the default selection. This is a project-level user preference noted here for downstream prompts that may surface options.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase scope and requirements
- `.planning/ROADMAP.md` §Phase 4 — goal, dependencies (Phase 1 + Phase 3), 5 success criteria
- `.planning/REQUIREMENTS.md` §Attendance & Check-in — CHK-01 through CHK-10
- `.planning/REQUIREMENTS.md` §Patient Management — PAT-11 (on-hold warn behavior), PAT-12 (zero-balance alert)
- `.planning/REQUIREMENTS.md` §Non-Functional — NFR-SEC-03 (HTTPS), NFR-SEC-04 (encryption at rest), NFR-SEC-06 (audit logging — already implemented Phase 1, reuse)

### Prior phase decisions that constrain Phase 4
- `.planning/phases/01-auth-security-foundation/01-CONTEXT.md` — D-09 staff role model (now extended in D-01), D-13/D-14 audit payload shape (reused for overrides)
- `.planning/phases/02-bilingual-infrastructure/02-CONTEXT.md` — Tailwind logical properties, Cairo/Inter fonts, white+blue palette, top-bar nav layout, atom inventory
- `.planning/phases/03-patient-and-company-data/03-CONTEXT.md` — D-04 (QR encodes `Patient._id` string), D-08 Modal pattern, `_formatPatient` includes `balanceAlert`

### Existing models (do not duplicate; reference these)
- `server/src/models/User.js` — role enum to extend (D-01); phone regex `/^(010|011|012|015)\d{8}$/`
- `server/src/models/Patient.js` — fields used: `sessionBalance`, `maxSessionsPerDay/Week/Month`, `weeklySchedule`, `status`, `qrCode`
- `server/src/models/AuditLog.js` — reuse for override audit (D-02a)

### Existing services (patterns to follow)
- `server/src/services/PatientService.js` — `_formatPatient` returns `balanceAlert`; `listPatients({search})` already supports manual-search backend; MVC + Service Layer reference
- `server/src/services/AdminService.js` — pattern for creating staff accounts (used to add receptionist creation flow)
- `server/src/services/AuthService.js` — RBAC and audit-log integration pattern

### Existing middleware
- `server/src/middleware/auth.js` — JWT auth (used by /api/checkins)
- `server/src/middleware/rbac.js` — role guard; will be called with `['admin','receptionist']` for check-in routes
- `server/src/app.js` — security middleware chain (cors → helmet → mongoSanitize → cookieParser → json → securityGate → headers); `/api/checkins` route registers here

### Existing frontend (Phase 2 + 3)
- `client/src/components/atoms/{Button,Input,Modal,Badge,Spinner}.jsx` — reuse for check-in UI
- `client/src/services/api.js` — Axios instance with JWT interceptor
- `client/src/services/patientService.js` — `listPatients({search})` already wired
- `client/src/store/slices/patientSlice.js` — pattern for new `checkinSlice`
- `client/src/App.jsx` — add `/checkins` route inside `DashboardLayout` Outlet; add nav link
- `client/src/i18n/locales/{ar,en}.json` — add `checkins.*` namespace keys

### Tech-stack constraints (from STACK.md)
- `html5-qrcode@2.3.8` — QR scanning library named in stack; Safari compatibility flagged in STATE.md → researcher to verify or propose `@zxing/browser` fallback
- `dexie@4` — IndexedDB wrapper (D-05); not yet in `package.json`, must be added
- `date-fns-tz` — timezone handling for Africa/Cairo dayKey (D-04a); add if not present (date-fns is already in stack)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `Modal` atom (Phase 2) — use for override-confirmation modal (D-02b)
- `Badge` atom — `warning` / `critical` / `success` variants for confirmation card
- `Button` atom with `loading` prop — submit/override actions
- `Input` atom — manual search field, override-reason textarea
- `Spinner` — scanner-initializing state, sync-in-progress
- `patientService.listPatients({search})` — already supports manual search; no new endpoint needed
- `_formatPatient` in `PatientService` — returns `balanceAlert` field; reuse for confirmation card
- `AuditLog` model + Phase 1 audit pattern — reuse for override audit (D-02a)
- Existing JWT-injected Axios instance — use for `POST /api/checkins`

### Established Patterns
- **MVC + Service Layer (NFR-MAINT-01):** all check-in business logic goes in `server/src/services/CheckinService.js`. Controller is a thin HTTP adapter. Routes register middleware (auth + rbac) and dispatch.
- **Atomic Mongoose ops:** `findOneAndUpdate` with conditional filter (already used in `PatientService.updateBalance`). D-04 follows same shape.
- **RTK slices:** `authSlice` and `patientSlice` show the createSlice + createAsyncThunk pattern for new `checkinSlice`.
- **Axios JWT injection:** `client/src/services/api.js` interceptor — no per-call config needed.
- **Bilingual `t()`:** every string in UI must come from translation files (I18N-02 inherited).
- **Logical CSS only (I18N-04):** `ms-/me-/ps-/pe-` not `ml-/mr-/pl-/pr-`.

### Integration Points
- Backend: register `/api/checkins` in `app.js` after `/api/companies`. New files: routes/checkins.js, controllers/CheckinController.js, services/CheckinService.js, models/Attendance.js, events/eventBus.js.
- Frontend: add route + nav link in `App.jsx` (D-03a). New files: pages/checkins/CheckinPage.jsx, pages/checkins/QueuePage.jsx, services/checkinService.js, services/offlineQueue.js (dexie wrapper), store/slices/checkinSlice.js, components/checkins/Scanner.jsx, components/checkins/ManualSearch.jsx, components/checkins/OverrideModal.jsx, components/checkins/ConfirmationCard.jsx.
- Phase 5 will subscribe to `eventBus 'checkin.completed'` to push clinical-note / doctor-visit-note popups.
- Phase 6 will subscribe to the same event for Socket.IO push (RTL-01..03) and use `Attendance.dayKey` + `weeklySchedule` for absence cron (ABS-01).
- Phase 7 will query `Attendance` with `{patientId, timestamp:-1}` for portal history (PRTL-03) and `{timestamp:-1}` for today's-check-ins dashboard (DASH-01).

</code_context>

<specifics>
## Specific Ideas

- Confirmation card shows: large patient name, "Checked in" with checkmark, new balance number, balance Badge (warning at ≤2, critical at 0). Auto-dismisses after 3s.
- Scanner viewfinder uses html5-qrcode with `formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE]` for performance. Camera permission requested on page mount; show fallback "use manual search" message if denied.
- Override modal lists every breached condition (e.g., "Daily limit reached (3/3)", "Weekly limit reached (12/12)", "Patient is on hold") with a single `overrideReason` textarea required to submit.
- Queued check-in Badge: distinct visual (e.g., a clock icon variant) so admin sees at a glance which entries are still pending sync vs synced.
- Resolve page (`/checkins/queue`) has columns: Patient, Scanned at, Method, Failure reason, Actions. Sort by scannedAt asc.
- "Receptionist" role label: in `t()`, AR `موظف الاستقبال`, EN `Receptionist`.

</specifics>

<deferred>
## Deferred Ideas

- **Service worker for true background sync** — current decision is foreground-only sync (D-05d). Background sync via service worker is a future enhancement; consider for Phase 8 (NFR-REL-02 reliability hardening).
- **Excused absence UI** — `Attendance.excusedAbsence` field is reserved (D-06) but no UI to set it in Phase 4. Phase 6 (ABS-05) builds the admin action.
- **Real-time push of check-in events to dashboards** — emit happens in Phase 4 (D-07), but the Socket.IO listener and dashboard rendering are Phase 6 (RTL-01..03).
- **Clinical note popup on check-in / doctor-visit unread banner** — Phase 5 (CLN-02, DOC-02) subscribes to `'checkin.completed'`.
- **Absence detection cron** — Phase 6 (ABS-01..06).
- **Today's check-in count on admin dashboard** — Phase 7 (DASH-01).
- **Patient portal attendance history** — Phase 7 (PRTL-03).
- **NFR-SEC-03 / NFR-SEC-04 verification** — these are deployment/infra concerns mapped to Phase 4 in REQUIREMENTS but are typically validated at NFR Hardening (Phase 8). Plan: ensure the Render deployment forces HTTPS and MongoDB Atlas encryption-at-rest is enabled (free tier already encrypts at rest); document verification steps in this phase's tasks but treat formal sign-off as Phase 8.

</deferred>

---

*Phase: 04-check-in-and-attendance*
*Context gathered: 2026-04-28*
