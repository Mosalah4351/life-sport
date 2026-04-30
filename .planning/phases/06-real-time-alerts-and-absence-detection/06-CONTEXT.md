# Phase 6: Real-Time Alerts & Absence Detection - Context

**Gathered:** 2026-04-30
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 6 connects the clinical data (Phase 5) and check-in flow (Phase 4) to a real-time push layer via Socket.IO, an automated absence detection system via node-cron, and SMS notifications via Twilio. Admin and physio dashboards receive live typed alerts through role-based WebSocket rooms. A scheduled cron job detects patients missing consecutive scheduled sessions and triggers both dashboard alerts and SMS notifications.

This phase implements RTL-01, RTL-02, RTL-03, ABS-01..ABS-06 and must integrate with the existing EventBus singleton, CheckinService event emissions, and the Patient model's `weeklySchedule` field.

</domain>

<decisions>
## Implementation Decisions

### Socket.IO Connection Architecture
- **D-01:** Socket.IO uses **role-based rooms** (`room:admin`, `room:physio`). On connect, server middleware validates JWT from `auth` option, extracts role, and joins the appropriate room.
- **D-02:** Authentication is **JWT on handshake** — client sends JWT in `io.connect({ auth: { token } })`. Server Socket.IO middleware validates before allowing connection.
- **D-03:** Events use **typed channels**: `alert:clinical` (→ physio), `alert:doctorNote` (→ physio), `alert:absence` (→ admin), `alert:lowBalance` (→ admin), `alert:checkin` (→ both). Each carries a structured payload.
- **D-04:** Client handles Render free-tier spin-down via **auto-reconnect with exponential backoff** (socket.io-client built-in). On reconnect, re-authenticate and re-join room. A REST **catch-up endpoint** (`GET /api/alerts?since=lastSeenTimestamp`) fetches alerts missed during disconnection.

### Absence Detection Logic
- **D-05:** "2 consecutive missed sessions" means **2 consecutive scheduled days with no attendance record**. If patient is scheduled Mon/Wed/Fri and misses Mon + Wed, that's 2 consecutive. Attending any scheduled day resets the counter.
- **D-06:** Cron job runs **every 4 hours** (Africa/Cairo timezone) for responsive detection within NFR-PERF-03's "within 2 hours" window.
- **D-07:** Excused absences (ABS-05) are **invisible to the counter** — an excused day is skipped in the sequence, not counted as a miss or a reset.
- **D-08:** Patients with **empty `weeklySchedule`** are skipped entirely by the cron — no schedule = no expected attendance = no absence detection.
- **D-09:** Absence alerts are **suppressed for patients with status `on_hold` or `discharged`** (ABS-06).

### Alert Data Model & Lifecycle
- **D-10:** Alerts live in a **separate `Alert` collection** (`{ type, patientId, severity, message, status, createdAt, resolvedAt, resolvedBy }`). Independent, queryable, indexable — dashboard reads don't require loading Patient documents.
- **D-11:** **4 alert types**: `absence`, `low_balance`, `zero_balance`, `clinical`. **3-state lifecycle**: `active` → `acknowledged` → `resolved`. Admin marks as "Contacted" (→ acknowledged) or "Patient On Hold" (→ resolved, optionally triggers patient status change).
- **D-12:** Alerts are **deduplicated by type + patient** — before creating, check if an `active` alert of the same type exists for that patient. Max one active alert per type per patient.
- **D-13:** Resolved alerts are **kept indefinitely** for audit history. Dashboard defaults to showing `active` alerts, with optional filter for resolved.

### SMS Integration (Twilio)
- **D-14:** SMS is **EventBus-mediated** — cron detects absence → creates Alert → emits `eventBus.emit('absence.detected', {...})` → SMS listener subscribes and sends via Twilio. Services never import Twilio code directly (RTL-03 compliance).
- **D-15:** SMS failures are handled via **log + admin alert** — if Twilio call fails, log the error and update the alert with SMS failure metadata. No retry logic.
- **D-16:** Twilio uses an **environment flag** `SMS_ENABLED` — `false` in development (logs SMS content to console), `true` in production with real credentials.

### Agent's Discretion
- Exact Alert model schema field names and indexes
- Socket.IO event payload shapes and serialization
- Cron job file structure and AbsenceService internal method decomposition
- Alert catch-up endpoint query parameter naming and pagination
- SMS message template wording (bilingual)
- EventBus event naming beyond the specified ones (e.g., `balance.low`, `balance.zero`)

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase scope and requirements
- `.planning/ROADMAP.md` §Phase 6 — goal, dependencies (Phase 4, Phase 5), and success criteria
- `.planning/REQUIREMENTS.md` §Real-Time Alerts — RTL-01, RTL-02, RTL-03
- `.planning/REQUIREMENTS.md` §Absence Detection — ABS-01..ABS-06

### Prior phase constraints
- `.planning/phases/05-clinical-features/05-CONTEXT.md` — clinical data model, check-in modal decisions, EventBus integration points
- `.planning/phases/04-check-in-and-attendance/04-CONTEXT.md` — check-in event flow, EventBus contract, offline queue patterns

### Existing backend integration points
- `server/src/events/eventBus.js` — EventEmitter singleton; currently handles `'checkin.completed'` events
- `server/src/services/CheckinService.js` — emits `eventBus.emit('checkin.completed', { patientId, attendanceId, method, timestamp })` at line 187
- `server/src/services/ClinicalService.js` — clinical note CRUD, doctor visit note creation (potential event emission points for real-time push)
- `server/src/services/ClinicalSessionService.js` — clinical session payload aggregation, acknowledgment logic, proceed gate
- `server/src/models/Patient.js` — has `weeklySchedule`, `clinicalNotes`, `doctorVisitNotes`, `status` fields
- `server/src/models/Attendance.js` — has `dayKey`, `excusedAbsence`, compound index on `patientId + dayKey`

### Existing frontend integration points
- `client/src/store/slices/` — existing Redux slices (`authSlice`, `checkinSlice`, `patientSlice`) to extend with alert state
- `client/src/components/atoms/Modal.jsx` — reusable modal for alert display
- `client/src/components/checkins/ClinicalSessionModal.jsx` — clinical modal pattern to reference for alert notifications

### Stack documentation
- Socket.IO v4.8 server/client docs — room management, authentication middleware, reconnection
- node-cron v4 docs — cron expression format, timezone support
- Twilio Node.js SDK v5 docs — `messages.create()` API

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `eventBus.js` singleton is ready for new event subscriptions — just add listeners for `'checkin.completed'`, `'absence.detected'`, `'balance.low'`, `'balance.zero'`.
- `Modal`, `Button`, `Badge` atoms can power alert notification UI components.
- Redux Toolkit store infrastructure supports adding an `alertSlice` for real-time alert state management.

### Established Patterns
- Backend follows strict MVC + Service Layer — AbsenceService, AlertService, SmsService will follow the same pattern.
- EventBus Observer pattern is established — Socket.IO bridge and SMS listener attach as subscribers, never imported by services.
- Bilingual + RTL constraints from Phase 2 apply to all new UI (alert badges, notification toasts, SMS templates).
- Attendance model has `excusedAbsence` boolean and `dayKey` string — cron can query by day range efficiently.

### Integration Points
- Socket.IO server attaches to the existing Express HTTP server (same port, upgrade handshake).
- Cron job initializes on server startup (`server/src/jobs/` directory pattern).
- Alert creation triggers both database write AND Socket.IO push via EventBus.
- SMS listener attaches to EventBus alongside Socket.IO listener — parallel subscribers to the same events.
- REST catch-up endpoint (`GET /api/alerts`) follows existing route/controller/service pattern.

</code_context>

<specifics>
## Specific Ideas

- EventBus is the central nervous system: all side effects (Socket.IO push, SMS, alert creation) subscribe to domain events, never called directly from services.
- The catch-up endpoint ensures no alerts are lost during Render's 15-min spin-down — client tracks `lastSeenTimestamp` and fetches on reconnect.
- Cron runs every 4 hours for maximum responsiveness within NFR-PERF-03 constraints.
- Alert deduplication prevents admin dashboard noise — one active alert per type per patient at a time.

</specifics>

<deferred>
## Deferred Ideas

- Admin dashboard UI for viewing/filtering alerts is Phase 7 scope (DASH-02).
- Patient portal display of alerts is Phase 7 scope.
- Performance optimization and load testing of Socket.IO connections is Phase 8 scope.
- Redis pub/sub for multi-instance Socket.IO scaling is out of scope (single Render instance sufficient for <200 patients).

</deferred>

---

*Phase: 06-real-time-alerts-and-absence-detection*
*Context gathered: 2026-04-30*
