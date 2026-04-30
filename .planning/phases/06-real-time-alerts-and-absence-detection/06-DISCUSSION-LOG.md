# Phase 6: Real-Time Alerts & Absence Detection - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-30
**Phase:** 06-real-time-alerts-and-absence-detection
**Areas discussed:** Socket.IO Connection Architecture, Absence Detection Logic, Alert Data Model & Lifecycle, SMS Integration (Twilio)

---

## Socket.IO Connection Architecture

### Q1: Client organization on Socket.IO server

| Option | Description | Selected |
|--------|-------------|----------|
| Role-based rooms ⭐ | On connect, join `room:admin` or `room:physio` based on JWT role. Simple, matches 3-role model. | ✓ |
| Per-user rooms | Each user joins `room:user_{userId}`. More granular but overkill for small clinic. | |
| Namespaces | Separate `/admin` and `/physio` namespaces. Clean separation but adds connection overhead. | |

**User's choice:** Role-based rooms
**Notes:** None

### Q2: Socket.IO authentication

| Option | Description | Selected |
|--------|-------------|----------|
| JWT on handshake ⭐ | Client sends JWT in `auth` option during `io.connect()`. Server middleware validates. | ✓ |
| No auth on socket | Rely on API-level auth only. Insecure — anyone could listen to clinical data. | |
| Session cookie | Authenticate via cookie. Doesn't fit stateless JWT architecture. | |

**User's choice:** JWT on handshake
**Notes:** None

### Q3: Event channel design

| Option | Description | Selected |
|--------|-------------|----------|
| Typed event channels ⭐ | Distinct event names per alert type: `alert:clinical`, `alert:doctorNote`, `alert:absence`, `alert:lowBalance`, `alert:checkin`. | ✓ |
| Single generic event | One `alert:new` event with `type` field in payload. Simpler server, messier client. | |

**User's choice:** Typed event channels
**Notes:** None

### Q4: Handling Render's 15-min spin-down

| Option | Description | Selected |
|--------|-------------|----------|
| Auto-reconnect + catch-up ⭐ | socket.io-client built-in reconnect. REST catch-up endpoint fetches missed alerts. | ✓ |
| Keep-alive ping | Periodic pings prevent spin-down. Wastes Render 750h/month. | |
| Ignore it | Just reconnect, no catch-up. Risk: missed alerts. | |

**User's choice:** Auto-reconnect with REST catch-up endpoint
**Notes:** None

---

## Absence Detection Logic

### Q5: What counts as "2 consecutive missed sessions"

| Option | Description | Selected |
|--------|-------------|----------|
| 2 consecutive scheduled days ⭐ | Miss Mon + Wed on Mon/Wed/Fri schedule = 2 consecutive. Attending resets counter. | ✓ |
| 2 calendar days in a row | Miss Tuesday + Wednesday regardless of schedule. Doesn't align with clinic thinking. | |
| 2 missed in any 7-day window | Frequency-based, not consecutive. Different semantic. | |

**User's choice:** 2 consecutive scheduled days
**Notes:** None

### Q6: Cron job timing

| Option | Description | Selected |
|--------|-------------|----------|
| Daily at 10 PM Cairo ⭐ | After clinic hours, alert first thing next morning. Meets NFR-PERF-03. | |
| Daily at midnight Cairo | Clean boundary, 4 hours after close. | |
| Multiple times daily | Every 4 hours. More responsive, meets "within 2 hours" strictly. | ✓ |

**User's choice:** Multiple times daily (every 4 hours)
**Notes:** User preferred more responsive detection over the recommended single daily run.

### Q7: Excused absences and the counter

| Option | Description | Selected |
|--------|-------------|----------|
| Skip in sequence ⭐ | Excused day is invisible to the counter. Most forgiving. | ✓ |
| Reset counter | Excusing a day resets counter to 0. More lenient but hides patterns. | |
| Counted but not alerted | Counter tracks internally but doesn't trigger. Least intuitive. | |

**User's choice:** Skip in sequence
**Notes:** None

### Q8: Patients with empty weeklySchedule

| Option | Description | Selected |
|--------|-------------|----------|
| Skip entirely ⭐ | No schedule = no absence detection. Cron only checks patients with schedule. | ✓ |
| Default to every weekday | Assume Mon-Fri. Risky — false alerts for walk-in patients. | |

**User's choice:** Skip entirely
**Notes:** None

---

## Alert Data Model & Lifecycle

### Q9: Alert storage

| Option | Description | Selected |
|--------|-------------|----------|
| Separate Alert collection ⭐ | Independent, queryable, indexable. Dashboard reads don't need Patient docs. | ✓ |
| Embedded in Patient | Simpler reads but growing documents, hard cross-patient queries. | |

**User's choice:** Separate Alert collection
**Notes:** None

### Q10: Alert types and status transitions

| Option | Description | Selected |
|--------|-------------|----------|
| 4 types + 3-state lifecycle ⭐ | Types: absence, low_balance, zero_balance, clinical. States: active → acknowledged → resolved. | ✓ |
| 2 types only | Absence + balance only. Loses unified alert view. | |
| 5+ granular types | More types than requirements call for. | |

**User's choice:** 4 types with 3-state lifecycle
**Notes:** None

### Q11: Duplicate alert handling

| Option | Description | Selected |
|--------|-------------|----------|
| Deduplicate by type + patient ⭐ | Check for existing active alert before creating. Max one per type per patient. | ✓ |
| Allow duplicates | Full history but noisy dashboard. | |
| Deduplicate with counter | One alert with triggerCount increment. Shows frequency without spam. | |

**User's choice:** Deduplicate by type + patient
**Notes:** None

### Q12: Resolved alert retention

| Option | Description | Selected |
|--------|-------------|----------|
| Keep indefinitely ⭐ | Filter by status. Simple, no data loss, useful for audits. | ✓ |
| Auto-expire after 30 days | TTL index removes resolved. Saves space, loses history. | |
| Archive to separate collection | Clean main collection but adds complexity. | |

**User's choice:** Keep indefinitely
**Notes:** None

---

## SMS Integration (Twilio)

### Q13: SMS trigger mechanism

| Option | Description | Selected |
|--------|-------------|----------|
| EventBus-mediated ⭐ | Cron → Alert → eventBus.emit('absence.detected') → SMS listener sends. Decoupled, RTL-03 compliant. | ✓ |
| Direct from cron job | Cron calls Twilio inline. Violates EventBus decoupling pattern. | |
| Queue-based | Job queue (Bull/Agenda). Overkill for <200 patients. | |

**User's choice:** EventBus-mediated
**Notes:** None

### Q14: SMS failure handling

| Option | Description | Selected |
|--------|-------------|----------|
| Log + admin alert ⭐ | Log error, update alert with SMS failure metadata. No retry. | ✓ |
| Retry 3 times with backoff | More robust but adds complexity, burns trial credits. | |
| Silent log only | Console.error only. Admin has no visibility. | |

**User's choice:** Log failure + create admin alert
**Notes:** None

### Q15: Development vs production Twilio config

| Option | Description | Selected |
|--------|-------------|----------|
| Environment flag (SMS_ENABLED) ⭐ | false in dev = console log, true in prod = real sends. Easy toggle. | ✓ |
| Always send | Use real Twilio trial everywhere. Burns credits. | |
| Mock Twilio client | Fake TwilioService for dev. More code to maintain. | |

**User's choice:** Environment flag with dry-run mode
**Notes:** None

---

## Agent's Discretion

- Alert model schema field names and indexes
- Socket.IO event payload shapes
- Cron job file structure and AbsenceService decomposition
- Alert catch-up endpoint query parameters
- SMS message template wording (bilingual)
- Additional EventBus event naming

## Deferred Ideas

- Admin dashboard alert UI → Phase 7
- Patient portal alert display → Phase 7
- Socket.IO load testing → Phase 8
- Redis pub/sub for multi-instance scaling → Out of scope
