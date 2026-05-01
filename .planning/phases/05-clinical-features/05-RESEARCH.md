# Phase 5: Clinical Features - Research

**Researched:** 2026-04-28
**Domain:** Clinical note lifecycle, acknowledgment workflows, and treatment-program modeling in MERN
**Confidence:** HIGH

## User Constraints

### Locked Decisions
- Single auto-open modal on check-in with three separate sections: Clinical Notes, Doctor Visit Notes, Treatment Program [VERIFIED: user-provided locked decision]
- Doctor notes block progress until acknowledged; clinical notes do not block but are acknowledged per check-in [VERIFIED: user-provided locked decision]
- Per-note doctor acknowledgment; acknowledged notes remain visible in session summary [VERIFIED: user-provided locked decision]
- Doctor-note acknowledgment allowed for physio + admin [VERIFIED: user-provided locked decision]
- Optional acknowledgment comment [VERIFIED: user-provided locked decision]
- Management UX lives on patient profile tabs [VERIFIED: user-provided locked decision]
- Clinical notes lifecycle: full CRUD [VERIFIED: user-provided locked decision]
- Doctor visit notes lifecycle: admin + physio create/edit [VERIFIED: user-provided locked decision]
- Clinical note ordering: severity then newest [VERIFIED: user-provided locked decision]
- Treatment modeled as structured list entries `{ modality, durationMinutes, isActive }` [VERIFIED: user-provided locked decision]
- Custom modalities are in-scope for Phase 5 [VERIFIED: user-provided locked decision]
- Active modality requires integer duration; program changes replace current program [VERIFIED: user-provided locked decision]
- Existing backend architecture is MVC + service layer with business logic in services [VERIFIED: /d/lifesport2/.planning/REQUIREMENTS.md NFR-MAINT-01, /d/lifesport2/server/src/services/PatientService.js]
- Existing check-in flow emits `eventBus` event `checkin.completed` [VERIFIED: /d/lifesport2/server/src/services/CheckinService.js]
- Check-in route currently authorizes admin/receptionist and physio consumption is downstream [VERIFIED: /d/lifesport2/server/src/routes/checkins.js]
- Bilingual Arabic-default + RTL logical CSS is required [VERIFIED: /d/lifesport2/.planning/REQUIREMENTS.md I18N-01..04, /d/lifesport2/client/src/i18n/index.js]

### Claude's Discretion
- Internal data model details for storing note acknowledgments and treatment snapshots at check-in [ASSUMED]
- Exact frontend state shape and API contract granularity for modal sections [ASSUMED]
- Validation tooling layering for nested treatment forms (React Hook Form only vs resolver-based schema validation) [ASSUMED]

### Deferred Ideas (OUT OF SCOPE)
- Socket.IO real-time push logic is Phase 6 scope, not Phase 5 implementation scope [VERIFIED: /d/lifesport2/.planning/ROADMAP.md]
- Absence cron and SMS logic are Phase 6 scope [VERIFIED: /d/lifesport2/.planning/ROADMAP.md]

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| CLN-01 | Admin/physio attach clinical note with severity | Standard stack + service-layer write pattern + RBAC map |
| CLN-02 | Active clinical notes appear at check-in popup | Modal architecture + check-in read aggregation pattern |
| CLN-03 | Physio acknowledges popup | Per-check-in acknowledgment model + API pattern |
| CLN-04 | Note stays active until deactivated | Soft-active flag + CRUD pattern |
| DOC-01 | Admin records doctor visit note | Doctor note schema + role matrix |
| DOC-02 | Unread banner on next check-in | Unread/ack status model + retrieval ordering |
| DOC-03 | Must acknowledge before proceed | Blocking gate in check-in session flow |
| DOC-04 | Unread persists across check-ins | Explicit per-note acknowledgment table pattern |
| DOC-05 | Doctor and clinical notes separated | Modal section contract + separate query channels |
| TRT-01 | Assign treatment modalities | Embedded program list modeling |
| TRT-02 | Duration + active/inactive toggle | Validation rules and conditional required logic |
| TRT-03 | Program shown at every check-in | Snapshot/read model from patient profile to session modal |

## Summary

The crux is a non-trivial workflow tension: Phase 5 must introduce clinically meaningful blocking behavior (doctor-note acknowledgment gate) without breaking the existing check-in atomicity and service-layer boundaries. The safest architecture is to keep check-in balance decrement logic unchanged in `CheckinService`, then resolve clinical overlays in a dedicated clinical service path consumed by the physio workflow UI after check-in event/read completion [VERIFIED: /d/lifesport2/server/src/services/CheckinService.js, /d/lifesport2/.planning/REQUIREMENTS.md CHK-03, CHK-10].

The established stack in this repo already supports the phase well: Mongoose subdocuments for patient-owned structured collections, React Hook Form for dynamic form state, and i18next + logical Tailwind utilities for bilingual UX constraints [VERIFIED: /d/lifesport2/server/package.json, /d/lifesport2/client/package.json, /d/lifesport2/client/src/i18n/index.js]. Official Mongoose docs confirm subdocuments are parent-lifecycle-owned and not independently saved, which directly matches treatment program and note arrays tied to patient profile ownership [CITED: https://mongoosejs.com/docs/subdocs.html].

A primary implementation risk is acknowledgment-state drift (especially doctor notes) if acknowledgment is modeled as a mutable flag without actor/time metadata. The recommended pattern is explicit per-note acknowledgment records with optional comment, role-validated acknowledger, and immutable timestamp. This satisfies DOC-03/04 and preserves auditable session summaries [VERIFIED: user-locked decisions, /d/lifesport2/.planning/REQUIREMENTS.md DOC-03, DOC-04].

**Primary recommendation:** Keep clinical data patient-owned in Mongoose subdocument arrays, enforce doctor-note acknowledgment with explicit ack records and role checks in service layer, and implement a three-section check-in modal fed by a single aggregated read endpoint [CITED: https://mongoosejs.com/docs/subdocs.html] [VERIFIED: user-locked decisions].

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Clinical note CRUD on patient profile tabs | API / Backend | Browser / Client | Authorization, validation, and persistence belong in backend; client is form/UI only [VERIFIED: /d/lifesport2/server/src/middleware/rbac.js, /d/lifesport2/server/src/services/PatientService.js] |
| Doctor-note unread/ack lifecycle | API / Backend | Browser / Client | Blocking semantics and persistence across check-ins require backend source of truth [VERIFIED: /d/lifesport2/.planning/REQUIREMENTS.md DOC-03, DOC-04] |
| Check-in modal rendering and interaction | Browser / Client | API / Backend | Modal behavior and section UI are frontend concerns backed by aggregated API payload [VERIFIED: user-locked decisions] |
| Progress blocking before session proceed | API / Backend | Browser / Client | Must be enforceable server-side, not only visual gating [ASSUMED] |
| Treatment program definition and replacement | API / Backend | Browser / Client | Structured list validation and replacement semantics are data integrity concerns [VERIFIED: user-locked decisions] |
| Severity + recency ordering | API / Backend | Browser / Client | Consistent ordering across clients is best produced server-side [ASSUMED] |

## Project Constraints (from CLAUDE.md)

- No `CLAUDE.md` file exists in repo root, so no additional project-level directives were discovered [VERIFIED: glob `/d/lifesport2/CLAUDE.md` returned none].

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| mongoose | 9.6.0 (published 2026-04-28) | Patient-bound modeling for notes/treatment subdocuments and atomic updates | Subdocument lifecycle and validators map directly to patient-owned clinical artifacts [VERIFIED: npm registry `npm view mongoose version time --json`] [CITED: https://mongoosejs.com/docs/subdocs.html] |
| express | 4.22.1 (published 2025-12-01) | Route/controller surface for clinical endpoints in existing API | Already used project-wide; keeps phase consistent with established backend architecture [VERIFIED: /d/lifesport2/server/package.json, npm registry `npm view express version time --json`] |
| react-hook-form | 7.74.0 (published 2026-04-25) | Dynamic nested form state for treatment rows and note inputs | Existing dependency; optimized for performant uncontrolled forms and dynamic inputs [VERIFIED: /d/lifesport2/client/package.json, npm registry `npm view react-hook-form version time --json`] |
| i18next + react-i18next | 26.0.8 / 17.0.3 | Arabic-default localization and language switching | Existing localization infrastructure must be reused for new clinical UI strings [VERIFIED: /d/lifesport2/client/package.json, /d/lifesport2/client/src/i18n/index.js, npm registry `npm view i18next version time --json`] |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| zod | 4.3.6 (published 2026-01-25) | Schema-level validation for complex request payloads | Use for non-trivial nested payload checks (treatment arrays, custom modality rules) before service calls [VERIFIED: npm registry `npm view zod version time --json`] |
| @hookform/resolvers | 5.2.2 (published 2025-09-14) | RHF integration with schema validators | Use when frontend must share strict shape constraints with backend contracts [VERIFIED: npm registry `npm view @hookform/resolvers version time --json`] |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Mongoose subdocument arrays on Patient | Separate top-level Note/Treatment collections with refs | Better independent querying at scale, but adds join/populate complexity and weakens patient-lifecycle coupling for current scope [CITED: https://mongoosejs.com/docs/subdocs.html] |
| RHF + optional resolver | Fully controlled form state manually in React | More boilerplate and higher rerender cost for dynamic row editing [VERIFIED: npm package readme `react-hook-form`] |

**Installation:**
```bash
npm install zod @hookform/resolvers
```

## Architecture Patterns

### System Architecture Diagram
```text
[Patient Profile Tabs UI]
      |
      | create/edit/deactivate (clinical notes, doctor notes, treatment program)
      v
[Clinical Routes + RBAC guard]
      |
      v
[Clinical Service Layer]
  |         |          \
  |         |           \__ validate payload + role constraints
  |         |
  |         +--> write patient-owned clinical/treatment subdocuments
  |
  +--> write doctor-note ack records (actor, time, optional comment)
      |
      v
[MongoDB Patient Document + embedded clinical state]

[Check-in completed event/read]
      |
      v
[Check-in Session Read Aggregator]
      |
      +--> ordered Clinical Notes (severity -> newest)
      +--> unread + acknowledged Doctor Notes
      +--> active Treatment Program entries
      v
[Single Auto-Open 3-Section Modal for Physio/Admin]
      |
      +--> doctor note ack required before proceed
      +--> clinical note ack non-blocking per check-in
      v
[Session Summary keeps acknowledged doctor notes visible]
```

### Recommended Project Structure
```text
server/src/
├── models/
│   └── Patient.js                  # Extend schema with clinical/treatment subdocs
├── services/
│   └── ClinicalService.js          # Clinical and doctor note business rules
├── controllers/
│   └── ClinicalController.js       # HTTP orchestration only
├── routes/
│   └── clinical.js                 # RBAC-protected endpoints

client/src/
├── pages/patients/                 # Patient profile tabs management UI
├── components/clinical/            # Modal sections + editors
├── services/clinicalService.js     # API client contract
└── store/slices/clinicalSlice.js   # Session modal state + ack actions
```

### Pattern 1: Patient-owned embedded subdocument collections
**What:** Store clinical notes, doctor notes, and treatment rows as embedded arrays under patient ownership.
**When to use:** When records are lifecycle-coupled to the patient and typically loaded together at check-in.
**Example:**
```javascript
// Source: https://mongoosejs.com/docs/subdocs.html
const noteSchema = new mongoose.Schema({
  type: { type: String, enum: ['clinical', 'doctor'], required: true },
  severity: { type: String, enum: ['info', 'warning', 'critical'] },
  body: { type: String, required: true },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

const patientSchema = new mongoose.Schema({
  clinicalArtifacts: [noteSchema]
});
```

### Pattern 2: Explicit doctor-note acknowledgment records
**What:** Persist per-note acknowledgments with actor role/user/time and optional comment.
**When to use:** Any blocking workflow where unread state must persist across sessions.
**Example:**
```javascript
// Source: project requirement + locked decisions
{
  noteId: ObjectId,
  acknowledgedBy: ObjectId,
  acknowledgedRole: 'physio' | 'admin',
  acknowledgedAt: Date,
  comment: String | null
}
```

### Pattern 3: Replacement semantics for treatment program
**What:** Replace active treatment program as a full list write, not row-level partial patching.
**When to use:** When product behavior is “program changes replace current program”.
**Example:**
```javascript
// Source: user-locked decision
await Patient.findByIdAndUpdate(patientId, {
  $set: { treatmentProgram: incomingRows }
}, { new: true, runValidators: true });
```

### Anti-Patterns to Avoid
- **Ack boolean only on doctor note:** Loses who/when/comment evidence and can break DOC-04 semantics [VERIFIED: /d/lifesport2/.planning/REQUIREMENTS.md DOC-04].
- **Frontend-only blocking gate:** Users can bypass unless server enforces unread doctor-note constraints [ASSUMED].
- **Mixed clinical/doctor rendering stream:** Conflicts with required separate labeled sections [VERIFIED: /d/lifesport2/.planning/REQUIREMENTS.md DOC-05].
- **Custom regex-heavy request validation everywhere:** Increases inconsistency; prefer schema-based validators [ASSUMED].

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Nested object validation + typed coercion | Ad-hoc manual if/else validation trees | Mongoose validators + optional zod schemas | Standard validators handle required/custom/update edge-cases more reliably [CITED: https://mongoosejs.com/docs/validation.html] |
| Dynamic repeating treatment row form state | Manual controlled-state arrays with custom key logic | react-hook-form field array pattern | Reduced rerender overhead and less key/order drift [VERIFIED: react-hook-form docs/readme availability] [ASSUMED on exact field-array API due 403 in direct docs fetch] |
| Transaction lifecycle handling | Manual start/commit/abort in every endpoint | `session.withTransaction()` / `connection.transaction()` | Built-in retry/abort semantics and better correctness [CITED: https://mongoosejs.com/docs/transactions.html] |

**Key insight:** Clinical workflows look straightforward, but unread/ack state, nested validation, and role-gated blocking behavior contain edge cases where custom hand-rolled logic tends to drift from requirements over time [VERIFIED: requirement set CLN/DOC/TRT + locked decisions].

## Common Pitfalls

### Pitfall 1: Update validators silently not running
**What goes wrong:** Invalid treatment rows are accepted during update operations.
**Why it happens:** Mongoose update validators do not run unless `runValidators` is enabled.
**How to avoid:** Require `{ runValidators: true }` for all mutation updates on notes/treatment.
**Warning signs:** Invalid enum modality or missing duration for active rows persists in DB.
Source: [CITED: https://mongoosejs.com/docs/validation.html]

### Pitfall 2: Transaction misuse with parallel operations
**What goes wrong:** Intermittent transaction errors or undefined behavior under load.
**Why it happens:** Parallel operations (`Promise.all`) inside one transaction/session.
**How to avoid:** Keep transaction steps sequential per session.
**Warning signs:** “Transaction already in progress” or partial rollback anomalies.
Source: [CITED: https://mongoosejs.com/docs/transactions.html]

### Pitfall 3: Subdocument default assumptions
**What goes wrong:** Nested defaults do not appear until subdocument path is explicitly set.
**Why it happens:** Mongoose applies subdoc defaults only after non-nullish subdoc assignment.
**How to avoid:** Initialize structured containers explicitly (or default to `{}` when appropriate).
**Warning signs:** Missing expected fields in newly created note/treatment structures.
Source: [CITED: https://mongoosejs.com/docs/subdocs.html]

### Pitfall 4: RBAC mismatch for doctor-note acknowledgment
**What goes wrong:** Unauthorized users acknowledge, or authorized users are blocked.
**Why it happens:** Inconsistent route guards vs service-level role checks.
**How to avoid:** Enforce guard + service assertion for allowed roles (`physio`, `admin`).
**Warning signs:** Acknowledgment API accepts receptionist token or rejects physio token.
Source: [VERIFIED: /d/lifesport2/server/src/middleware/rbac.js, user-locked decision]

## Code Examples

### Mongoose update with validators for replacement semantics
```javascript
// Source: https://mongoosejs.com/docs/validation.html
await Patient.findByIdAndUpdate(
  patientId,
  { $set: { treatmentProgram: rows } },
  { new: true, runValidators: true }
);
```

### Transaction wrapper for multi-write clinical workflow
```javascript
// Source: https://mongoosejs.com/docs/transactions.html
await mongoose.connection.transaction(async (session) => {
  await Patient.updateOne({ _id: patientId }, update, { session, runValidators: true });
  await AuditLog.create([{ actionType: 'CLINICAL_UPDATE', actorUserId }], { session });
});
```

### Role guard pattern aligned to existing codebase
```javascript
// Source: /d/lifesport2/server/src/middleware/rbac.js
router.post('/doctor-notes/:id/ack', authenticate, guard(['admin', 'physio']), controller.ackDoctorNote);
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Manual transaction lifecycle boilerplate | `withTransaction()` / `connection.transaction()` helpers | Modern Mongoose guidance | Fewer rollback/retry defects in multi-write flows [CITED: https://mongoosejs.com/docs/transactions.html] |
| Flat ad-hoc form state for dynamic list inputs | Hook-based dynamic field management (RHF ecosystem) | Widely adopted in modern React forms | Lower rerender cost and clearer nested form handling [VERIFIED: react-hook-form package positioning/readme] |
| Ambiguous mixed-alert rendering | Explicitly separated clinical vs doctor note sections | Product requirement lock for this phase | Clearer clinician decision flow and deterministic blocking semantics [VERIFIED: DOC-05 + locked decisions] |

**Deprecated/outdated:**
- Assuming Mongoose update calls validate by default is outdated and incorrect for many update paths [CITED: https://mongoosejs.com/docs/validation.html].

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Server must enforce doctor-note block before any “session proceed” transition endpoint | Architecture Patterns | Could permit bypass and violate DOC-03 |
| A2 | Severity ordering should be normalized in backend query/sort mapping rather than client sorting | Architectural Responsibility Map | Inconsistent ordering across clients |
| A3 | RHF `useFieldArray` should be the selected dynamic pattern for treatment rows in this codebase | Don’t Hand-Roll | Potential rework if team chooses alternate pattern |

## Open Questions

1. **What exact endpoint represents “session proceed” after check-in in current frontend flow?**
   - What we know: Check-in write endpoint exists and emits `checkin.completed` [VERIFIED: /d/lifesport2/server/src/services/CheckinService.js].
   - What's unclear: Whether a dedicated “proceed/close” endpoint exists where doctor-note block is best enforced.
   - Recommendation: Define this endpoint contract in planning Wave 0 and make blocking server-enforced there.

2. **Should historical acknowledged clinical notes be persisted per check-in or only latest ack state?**
   - What we know: Clinical notes are non-blocking and acknowledged per check-in per locked decisions.
   - What's unclear: Required retention granularity for compliance/audit.
   - Recommendation: Store per-check-in ack event row unless user explicitly approves lighter strategy.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Server/client build + tests | ✓ | v24.14.0 | — |
| npm/npx | Package install and scripts | ✓ | 11.9.0 | — |
| jest (local script) | Validation architecture | ✓ (via project script) | 29.7.0 in package.json | run through `npm --prefix server test` |
| MongoDB runtime | Clinical persistence testing | [ASSUMED] | — | Use `mongodb-memory-server` for automated tests [VERIFIED: /d/lifesport2/server/package.json] |

**Missing dependencies with no fallback:**
- None identified in this research pass [ASSUMED].

**Missing dependencies with fallback:**
- Standalone MongoDB local daemon may be absent; fallback is in-memory MongoDB test harness for unit/integration testing [VERIFIED: /d/lifesport2/server/package.json].

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest 29.7.0 [VERIFIED: /d/lifesport2/server/package.json] |
| Config file | none detected (use script defaults) [VERIFIED: glob `/d/lifesport2/server/jest.config.*` none] |
| Quick run command | `npm --prefix /d/lifesport2/server run test:unit -- --runInBand` |
| Full suite command | `npm --prefix /d/lifesport2/server test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| CLN-01..04 | Clinical note CRUD + active/deactivate + ack | unit + integration | `npm --prefix /d/lifesport2/server run test:unit -- --runInBand` | ❌ Wave 0 |
| DOC-01..05 | Doctor note unread persistence + blocking ack | integration | `npm --prefix /d/lifesport2/server run test:integration -- --runInBand` | ❌ Wave 0 |
| TRT-01..03 | Treatment schema/validation and check-in display | unit + integration | `npm --prefix /d/lifesport2/server run test:unit -- --runInBand` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `npm --prefix /d/lifesport2/server run test:unit -- --runInBand`
- **Per wave merge:** `npm --prefix /d/lifesport2/server test`
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `/d/lifesport2/server/tests/unit/ClinicalService.test.js` — covers CLN-01..04, TRT-01..02
- [ ] `/d/lifesport2/server/tests/integration/clinical.routes.test.js` — covers DOC-01..05 and RBAC
- [ ] `/d/lifesport2/server/tests/fixtures/patientClinicalFactory.js` — shared data fixtures
- [ ] `/d/lifesport2/client/src/components/clinical/__tests__/CheckinClinicalModal.test.jsx` — modal behavior and blocking UX

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | Existing JWT auth middleware on all protected routes [VERIFIED: /d/lifesport2/server/src/routes/patients.js, /d/lifesport2/server/src/routes/checkins.js] |
| V3 Session Management | yes | Existing token/session approach from prior phases [VERIFIED: /d/lifesport2/.planning/ROADMAP.md Phase 1] |
| V4 Access Control | yes | `guard([...roles])` + service-level role assertions [VERIFIED: /d/lifesport2/server/src/middleware/rbac.js] |
| V5 Input Validation | yes | Mongoose validators (+ optional zod in request boundary) [CITED: https://mongoosejs.com/docs/validation.html] [VERIFIED: npm zod availability] |
| V6 Cryptography | no (phase-local) | No new cryptographic primitive needed in this phase [ASSUMED] |

### Known Threat Patterns for MERN clinical workflow

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Unauthorized note acknowledgment | Elevation of Privilege | RBAC guard + role check in service method [VERIFIED: /d/lifesport2/server/src/middleware/rbac.js] |
| Injection via note/comment payload | Tampering | express-mongo-sanitize + Mongoose schema validation [VERIFIED: /d/lifesport2/server/src/app.js] [CITED: https://mongoosejs.com/docs/validation.html] |
| Replay or forged “ack done” client state | Spoofing/Tampering | Server-source unread check before allowing proceed [ASSUMED] |
| Overwriting treatment with malformed rows | Tampering | Strict enum/integer validation + `runValidators: true` on updates [CITED: https://mongoosejs.com/docs/validation.html] |

## Sources

### Primary (HIGH confidence)
- npm registry (`npm view`) — versions and publish timelines for mongoose/express/react-hook-form/date-fns/i18next/zod/@hookform/resolvers
- https://mongoosejs.com/docs/subdocs.html — subdocument lifecycle, defaults, parent ownership
- https://mongoosejs.com/docs/transactions.html — transaction helpers and caveats
- https://mongoosejs.com/docs/validation.html — validators, update validator behavior
- /d/lifesport2/server/src/services/CheckinService.js — checkin event emission and current flow
- /d/lifesport2/server/src/middleware/rbac.js — role guard behavior
- /d/lifesport2/server/src/routes/checkins.js — current check-in route access
- /d/lifesport2/client/src/i18n/index.js — RTL/LTR direction handling
- /d/lifesport2/client/src/pages/patients/PatientProfilePage.jsx — existing patient profile management UX surface

### Secondary (MEDIUM confidence)
- react-hook-form package README from npm registry — ecosystem guidance and capability summary

### Tertiary (LOW confidence)
- None

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Verified against current npm registry and repo-installed stack.
- Architecture: HIGH - Locked product decisions plus direct codebase pattern verification.
- Pitfalls: HIGH - Backed by official Mongoose docs and existing project constraints.

**Research date:** 2026-04-28
**Valid until:** 2026-05-28
