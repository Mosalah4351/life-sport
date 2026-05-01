# Phase 5: Clinical Features - Context

**Gathered:** 2026-04-28
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 5 delivers clinical features that appear at and after patient check-in: clinical notes, doctor visit notes, and treatment programs. Staff (admin/physio) manage these artifacts from patient profile workflows, and physiotherapy-facing check-in UX enforces acknowledgment behavior where required.

This phase implements CLN-01..04, DOC-01..05, TRT-01..03 and must stay compatible with the Phase 4 check-in flow and EventBus integration points.

</domain>

<decisions>
## Implementation Decisions

### Check-in Clinical Surface
- **D-01:** On patient check-in, clinical information opens in a **single auto-open modal**.
- **D-02:** The modal contains **three separate labeled sections**: Clinical Notes, Doctor Visit Notes, Treatment Program.
- **D-03:** After modal handling, keep a **compact post-modal summary** visible during the session.

### Acknowledgment Rules
- **D-04:** **Doctor visit notes block progression** until acknowledgment; clinical notes do not block.
- **D-05:** Clinical notes use **acknowledge-for-this-check-in** behavior; notes remain active until manually deactivated (CLN-04).
- **D-06:** Doctor visit acknowledgment is **per-note required** (not acknowledge-all).
- **D-07:** Acknowledged doctor notes remain visible in the session summary with acknowledged state.
- **D-08:** Doctor-note acknowledgment is allowed for **physio + admin**.
- **D-09:** Acknowledgment comment is **optional**.

### Patient-side Management UX
- **D-10:** Management lives in **patient profile tabs/sections** (not separate top-level pages).
- **D-11:** Clinical notes are **full CRUD** in Phase 5.
- **D-12:** Doctor visit notes are **create/edit for admin + physio**.
- **D-13:** Clinical notes are ordered by **severity first, then newest**.

### Treatment Program Model
- **D-14:** Treatment program uses a **structured list**: `{ modality, durationMinutes, isActive }`.
- **D-15:** **Custom modalities are in scope in Phase 5** (accepted scope expansion beyond initial fixed six).
- **D-16:** Active modality requires **integer duration minutes**.
- **D-17:** Treatment updates **replace current program state**.

### Claude's Discretion
- Exact API endpoint naming and route grouping for clinical/treatment resources
- Exact Redux slice shape and component boundaries for modal tabs and profile tabs
- Exact audit payload field names for clinical acknowledgment metadata

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase scope and requirements
- `.planning/ROADMAP.md` §Phase 5 — goal, dependencies, and success criteria
- `.planning/REQUIREMENTS.md` §Clinical Notes — CLN-01..04
- `.planning/REQUIREMENTS.md` §Doctor Visit Notes — DOC-01..05
- `.planning/REQUIREMENTS.md` §Treatment Program — TRT-01..03

### Prior phase constraints
- `.planning/phases/02-bilingual-infrastructure/02-CONTEXT.md` — bilingual + RTL + visual consistency constraints
- `.planning/phases/03-patient-and-company-data/03-CONTEXT.md` — patient profile management patterns and reusable atoms
- `.planning/phases/04-check-in-and-attendance/04-CONTEXT.md` — check-in event flow, existing modal/check-in UX decisions, and EventBus contract

### Existing backend integration points
- `server/src/services/CheckinService.js` — emits `eventBus.emit('checkin.completed', ...)`
- `server/src/routes/checkins.js` — current check-in RBAC and route registration pattern
- `server/src/events/eventBus.js` — EventEmitter singleton used for check-in events

### Existing frontend integration points
- `client/src/pages/checkins/CheckinPage.jsx` — current check-in page and modal flow patterns
- `client/src/pages/patients/PatientProfilePage.jsx` — current patient profile editing surface to extend
- `client/src/App.jsx` — protected-route structure and dashboard layout/nav integration
- `client/src/components/atoms/{Modal,Button,Badge,Input}.jsx` — reusable UI atoms

### Research artifact
- `.planning/phases/05-clinical-features/05-RESEARCH.md` — standard stack, architecture patterns, pitfalls, and code examples for Phase 5

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `Modal`, `Button`, `Badge`, `Input` atoms can power both patient profile tab actions and check-in clinical modal sections.
- `PatientProfilePage` already contains editable patient-side workflows and modal interactions that can host clinical/treatment tabs.
- `CheckinPage` already handles status-driven modal rendering and post-check-in UI transitions.

### Established Patterns
- Backend follows strict MVC + Service Layer; business logic remains in services.
- Check-in side effects currently run from `CheckinService` with EventBus emission at completion.
- Frontend uses Redux Toolkit + service modules + i18n translation keys.
- Bilingual + RTL constraints are mandatory from Phase 2 decisions.

### Integration Points
- Clinical read aggregation for modal sections should attach to post-check-in flow without breaking atomic decrement logic.
- Doctor-note blocking/ack endpoints must integrate with role model (admin/physio) and check-in progression state.
- Patient profile routes/components should host create/edit/deactivate operations for clinical notes and treatment program replacement.

</code_context>

<specifics>
## Specific Ideas

- Single auto-open modal with explicit section headers: Clinical Notes / Doctor Visit Notes / Treatment Program.
- Doctor notes require per-note acknowledgment before proceeding; acknowledged notes remain visible in-session.
- Patient profile is the source of truth management surface for all three domains.
- Treatment supports custom modalities in this phase, with strict integer duration for active rows.

</specifics>

<deferred>
## Deferred Ideas

- Real-time Socket.IO push implementation details are still Phase 6 scope, while Phase 5 focuses on clinical data + acknowledgment behavior.
- Absence/SMS behavior remains Phase 6.

</deferred>

---

*Phase: 05-clinical-features*
*Context gathered: 2026-04-28*
