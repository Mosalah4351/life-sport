# Project Research Summary

**Project:** Life Sport — Physical Therapy Clinic Management System
**Domain:** Healthcare operations / Clinic management (Egyptian market, MERN stack)
**Researched:** 2026-04-27
**Confidence:** HIGH

## Executive Summary

Life Sport is a physical therapy clinic management system for a single-branch Egyptian clinic, replacing paper-based patient tracking with a digital MERN-stack platform serving three roles: admin/receptionist, physiotherapist, and patient. Unlike Western PT software (WebPT, Fusion) built for US insurance-based billing and appointment scheduling, this product serves a fundamentally different market: prepaid session balances, walk-in check-in culture, company-contracted billing in EGP, phone-based authentication, and Arabic RTL as the primary language. The recommended architecture is a strict MVC + Service Layer backend (Express 4 on Render) paired with an Atomic Design React frontend (Vite on Vercel), connected via EventBus → Socket.IO for real-time clinical alert push and node-cron for daily absence detection.

The single most critical technical decision is **atomic session balance management** — every check-in must decrement balance via `findOneAndUpdate` with `$inc`, never read-then-write, wrapped in a MongoDB transaction alongside attendance record creation. The two highest-risk implementation challenges are the **offline QR check-in queue** (must persist to IndexedDB, not in-memory, with idempotency keys for deduplication) and **RTL Arabic from day one** (using Tailwind logical properties `ms-`/`me-`/`pe-`/`ps-` instead of `ml-`/`mr-`/`pl-`/`pr-`, with `dir="rtl"` on `<html>` from the first render). These are not features to retrofit — they are architectural constraints that must exist in the foundation.

All 12 functional requirements (FR-01 through FR-12) are P1 by course mandate (CS347, 2-3 week deadline, solo developer, Waterfall methodology). There is no feature cutting — only build-order optimization. The dependency graph dictates: auth first (gates everything), patient registration second (data foundation), then check-in + balance (core business value), then clinical notes + treatment programs (clinical features), then real-time alerts + absence detection (cross-cutting), then dashboard + portal (aggregation layers). Render free-tier spin-down threatens Socket.IO and cron reliability — mitigate with keep-alive pings and a startup-check pattern for missed cron runs.

## Key Findings

### Recommended Stack

Use conservative, battle-tested versions across the board. React 18 (not 19), Express 4 (not 5), Tailwind 3 (not 4), React Router 6 (not 7), Jest 29 (not 30), and Mongoose 8 (not 9). Every "next major version" was evaluated and rejected due to breaking changes that would consume days of migration debugging on a 2-3 week deadline. The split deployment — Vercel for frontend, Render (Frankfurt) for backend — is a stack-level decision, not just deployment: Socket.IO requires persistent connections and node-cron requires a long-running process, both impossible on Vercel's serverless model.

**Core technologies:**
- **React 18.3** — UI framework; React 19 breaks `forwardRef` and ecosystem compatibility
- **Express 4.22** — HTTP backend; Express 5 has breaking route/syntax changes not worth the migration
- **Mongoose 8.9** — MongoDB ODM; stable async API, good TypeScript support, Atlas compatible
- **Vite 5.4** — Build tool; fast HMR, proven for MERN projects (Vite 8 requires Node ≥20.19)
- **Tailwind CSS 3.4** — Utility CSS; has `rtl:`/`ltr:` variants and `tailwind.config.js` (Tailwind 4 rewrites everything)
- **Socket.IO 4.8** — Real-time push; `connectionStateRecovery` for auto packet replay after disconnects
- **node-cron 4.2** — Scheduled jobs; Africa/Cairo timezone support for absence detection
- **Redux Toolkit 2** — Global state; auth, alerts, Socket.IO updates, multiple roles justify the structure
- **react-i18next 17 + i18next 26** — Bilingual RTL/LTR; Arabic default, dynamic `dir` toggle

### Expected Features

**Must have (table stakes — all 12 FRs are P1 by course mandate):**
- Phone-based auth with JWT + lockout (FR-11) — gates every other feature
- Patient registration + QR generation (FR-01) — data foundation for everything
- Session balance with atomic decrement + admin-defined limits (FR-05) — core business value
- QR + Manual check-in (FR-02, FR-03) — daily operational workflow
- Company contract billing in EGP (FR-04) — Egyptian billing model
- Clinical notes with severity popups (FR-06) — patient safety
- Doctor visit note acknowledgment (FR-08) — clinical workflow
- Treatment program management (FR-09) — session structure
- Absence detection + SMS (FR-07) — revenue protection for company billing
- Admin dashboard (FR-10) — command center, built last (aggregates all data)
- Patient portal — read-only self-service (FR-12)

**Differentiators (vs. Western PT software):**
- QR walk-in check-in (Western uses appointment-based)
- Offline queue with IndexedDB persistence (Western cloud SaaS assumes always-on internet)
- Prepaid session balance model (Western uses insurance authorization tracking)
- Automated absence detection with 2-consecutive-missed threshold (Western does appointment reminders)
- Arabic RTL bilingual from current scope (Western is English-only)

**Defer (Later Scope):**
- Appointment scheduling, HEP exercise library, telehealth, multi-branch, AI documentation, insurance claims — all explicitly out of scope or anti-features per PROJECT.md

### Architecture Approach

Strict MVC + Service Layer (NFR-06.1 course requirement): Mongoose models define schemas, React is the view, controllers are 5-10 line HTTP adapters, and services contain ALL business logic via inheritance from BaseService. An EventBus singleton (Observer pattern) decouples services from Socket.IO — services emit events, socket handlers subscribe. The Strategy pattern unifies QR and manual check-in into a single `AttendanceService.checkIn({ method })` entry point. Atomic Design structures the React component hierarchy (Atoms → Molecules → Organisms → Pages), mapping naturally to the three user roles.

**Major components:**
1. **Security Middleware Chain** — cors → helmet → json → sanitize → rateLimit → auth → routes → errorHandler
2. **Service Layer** (BaseService → 10+ child services) — all business logic, independently testable
3. **EventBus + Socket.IO** — Observer pattern for real-time alert push to admin/physio rooms
4. **node-cron + AbsenceService** — daily absence detection at 9AM Africa/Cairo with startup-check resilience
5. **Offline Queue** — client-side IndexedDB persistence with UUID idempotency keys and sync endpoint
6. **SmsService interface** — TwilioSmsService (production) + LogSmsService (dev/demo) abstraction

### Critical Pitfalls

1. **Session balance race condition** — Concurrent check-ins cause double-decrement with read-then-write. Use `findOneAndUpdate` with `$inc` and `$gt: 0` guard, wrapped in a MongoDB transaction with attendance record creation. Never allow `findById` → `save()` for balance.

2. **Render free-tier spin-down kills Socket.IO + cron** — 15-minute idle timeout destroys WebSocket connections and stops cron. Mitigate with UptimeRobot keep-alive ping every 14 minutes + startup-check pattern ("Has the absence detector run today? If not, run it now").

3. **RTL Arabic breaks with hardcoded directional CSS** — Building English first then "adding Arabic" costs 3-5x more. Must use Tailwind logical properties (`ms-`/`me-`/`pe-`/`ps-`/`text-start`/`end-0`) from day one, set `dir="rtl"` on `<html>` from first render, and ban `ml-`/`mr-`/`pl-`/`pr-` in code review.

4. **Offline queue loses data on browser refresh** — In-memory queues vanish on page close. Use IndexedDB via `idb` library, add UUID idempotency keys to prevent double-decrement on sync, show queue count in UI.

5. **Socket.IO listener accumulation on reconnect** — Registering `socket.on()` inside the `connect` handler causes alerts to fire N times after N reconnects. Register data listeners OUTSIDE connect; use `connect` only for rejoining rooms and state sync.

## Implications for Roadmap

### Phase 1: Foundation (Auth, Models, RTL Infrastructure)

**Rationale:** Auth gates every protected endpoint. Mongoose models are the data layer all services depend on. RTL i18n must exist before any component is written — retrofitting costs 3-5x more. EventBus must have a `reset()` method from day one for test isolation. The security middleware chain protects all subsequent routes.

**Delivers:** Working Express server with security chain, all 8 Mongoose models, JWT auth with lockout, React app with Vite + Tailwind RTL + i18n, Redux store with authSlice, Axios interceptors, EventBus singleton with `reset()`.

**Addresses:** FR-11 (Auth), NFR-02 (Security), NFR-04 (Bilingual RTL)

**Avoids:** Pitfall #3 (RTL retrofit), Pitfall #8 (EventBus test contamination)

### Phase 2: Core Business (Patient, Company, Check-In, Balance)

**Rationale:** Patient registration is the data foundation — every clinical, billing, and attendance feature references a patient record. Company contracts are referenced by patients. Check-in with atomic balance decrement is the core value proposition. This phase implements the Strategy pattern for QR vs Manual check-in.

**Delivers:** PatientService + CompanyService, QR code generation, session balance with atomic `findOneAndUpdate` + `$inc`, attendance records with idempotency keys, offline queue with IndexedDB persistence and sync endpoint.

**Addresses:** FR-01 (Registration + QR), FR-04 (Company contracts), FR-02 (QR check-in), FR-03 (Manual check-in), FR-05 (Session balance + limits), Self-pay pricing, Balance top-up, Offline queue

**Avoids:** Pitfall #2 (offline queue data loss), Pitfall #3 (balance race condition)

### Phase 3: Clinical Features + Real-Time Alerts

**Rationale:** Clinical notes, doctor visit notes, and treatment programs all depend on patient records (Phase 2). Socket.IO handler subscribes to EventBus events that services emit — services must exist before wiring up real-time push. The absence detector depends on attendance records (Phase 2) and the SmsService interface.

**Delivers:** ClinicalNoteService with severity popups, DoctorVisitNoteService with mandatory acknowledgment, TreatmentService with modality management, Socket.IO server + handler + room-based push, node-cron absence checker with Africa/Cairo timezone, SmsService (Twilio + Log implementations), AlertService for low-balance and absence alerts.

**Addresses:** FR-06 (Clinical notes + alerts), FR-08 (Doctor visit notes), FR-09 (Treatment programs), FR-07 (Absence detection + SMS)

**Avoids:** Pitfall #1 (Render spin-down — keep-alive + startup-check), Pitfall #5 (Socket.IO listener duplication), Pitfall #6 (cron timezone drift), Pitfall #7 (Twilio trial limitation — SmsService abstraction)

### Phase 4: Aggregation + Portal (Dashboard, Patient Portal)

**Rationale:** The admin dashboard aggregates data from every subsystem — it must be built last, not first. The patient portal is read-only and displays data from all patient-related APIs. Both are composition layers over existing services.

**Delivers:** DashboardService with pre-aggregated daily stats, admin dashboard UI, read-only patient portal with balance/attendance/treatment/doctor visit views.

**Addresses:** FR-10 (Admin dashboard), FR-12 (Patient portal)

**Avoids:** Performance trap — dashboard must use pre-aggregated summaries, not raw attendance record queries that degrade at scale.

### Phase 5: Integration Testing + Polish

**Rationale:** 70% service test coverage is an NFR (NFR-06.2). Factory pattern for test data. End-to-end flow testing (check-in → balance decrement → alert push → absence detection). Postman API documentation. Performance verification against NFR-01 targets.

**Delivers:** Test suite with ≥70% service coverage, integration tests for all API routes, E2E flow validation, Postman collection, verified NFR compliance.

**Addresses:** NFR-06 (Maintainability + test coverage), NFR-01 (Performance), NFR-03 (Reliability)

### Phase Ordering Rationale

- **Auth before everything:** Every protected endpoint requires JWT middleware. Building auth first means all features have security from the start.
- **Data layer before business logic:** 8 Mongoose models must exist before any service can be implemented.
- **Patient before Attendance:** Attendance records reference patients; session balance lives on Patient model.
- **Services before Socket.IO:** Socket handler subscribes to EventBus events that services emit — build emitters first.
- **SmsService abstraction before Twilio calls:** Design the interface first, implement Twilio + Log versions, avoiding Twilio lock-in.
- **Dashboard last:** It aggregates from all other features. Building it first creates coupling to incomplete APIs.
- **Offline queue with check-in (not after):** The queue wraps the existing check-in API — but it must use IndexedDB from day one, not an in-memory placeholder "to be upgraded later."

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 2 (Offline Queue):** IndexedDB + `idb` library usage patterns, sync endpoint design with batch processing, UUID idempotency verification flow
- **Phase 3 (Socket.IO):** Room-based broadcasting architecture, `connectionStateRecovery` configuration, CORS for cross-origin WebSocket (Vercel → Render)
- **Phase 3 (Absence Detection):** Startup-check pattern for missed cron runs after Render spin-down, Twilio trial account workflow for demo presentation

Phases with standard patterns (skip research-phase):
- **Phase 1 (Auth):** JWT + bcrypt is extremely well-documented; Express middleware chain is standard
- **Phase 1 (RTL i18n):** react-i18next + Tailwind logical properties has clear documentation
- **Phase 2 (CRUD):** PatientService, CompanyService, TreatmentService are standard Mongoose CRUD with BaseService inheritance
- **Phase 4 (Dashboard/Portal):** Read-only aggregation views over existing services — no novel patterns

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All versions verified from npm registry; version incompatibilities documented with specific breaking changes; alternatives analyzed for every "avoid" decision |
| Features | HIGH | Feature landscape verified against WebPT, Fusion, and PROJECT.md; Egyptian market differences clearly articulated; anti-features well-justified |
| Architecture | HIGH | Patterns (MVC+Service, Observer, Strategy, Singleton, Middleware Chain) are standard and well-documented; build order derived from dependency graph; anti-patterns identified with correct alternatives |
| Pitfalls | HIGH | All 8 critical pitfalls verified against official docs (Socket.IO, Render, Twilio, Mongoose); prevention strategies are concrete and testable; phase mapping prevents late discovery |

**Overall confidence:** HIGH

### Gaps to Address

- **html5-qrcode browser compatibility:** The library hasn't been updated since 2023. Need to verify it works on Safari iOS and clinic devices during Phase 2 planning. May need a fallback manual-entry flow if camera permissions are denied.
- **Egyptian DST policy volatility:** Egypt's DST schedule has changed multiple times (2023: no DST; 2024: DST reinstated). While `Africa/Cairo` IANA timezone handles this automatically, the cron schedule should be tested during a DST transition boundary in Phase 3.
- **bcrypt node-gyp on Windows:** If the Windows dev environment lacks C++ build tools, `bcrypt` native compilation will fail. Fallback to `bcryptjs` (pure JS) is documented but should be verified in Phase 1 setup.
- **QR code HMAC security:** Current design encodes only patient ID in QR codes. If security requirements tighten, need to add HMAC signature to QR payload during Phase 2. This is flagged but not blocking.
- **Render free-tier reliability for demo:** Keep-alive ping mitigates spin-down, but the 750 free hours/month limit and potential cold-start latency (~60s) need monitoring. Document paid-tier upgrade path ($7/mo) as a known cost.

## Sources

### Primary (HIGH confidence)
- npm registry (registry.npmjs.org) — all version numbers, peer dependencies, breaking changes verified directly
- Express 5 Migration Guide (expressjs.com/en/guide/migrating-5.html) — Express 4→5 breaking changes
- Socket.IO official docs — rooms, connection state recovery, troubleshooting, CORS, server options
- Mongoose official docs — schemas, transactions, middleware hooks
- Twilio official docs — SMS quickstart, trial account limitations, E.164 format
- Render official docs — free tier limitations, 15-minute idle spin-down
- WebPT official features page — EMR, scheduling, billing, HEP, AI tools
- Fusion by Ensora Health product page — AI Session Assistant, billing, portal
- PROJECT.md — 12 functional requirements, NFRs, architecture mandates, Egyptian clinic context

### Secondary (MEDIUM confidence)
- React 19 changelog (github.com/facebook/react) — forwardRef removal, new JSX transform
- React Router v7 docs (remix.run) — Remix merger, loaders/actions API
- Tailwind CSS v4 docs — CSS-first config, @theme directives
- Mongoose 9 changelog (github.com/Automattic/mongoose) — Node ≥20.19 requirement
- react-i18next official docs — testing patterns, useTranslation hook
- Personal domain knowledge — Egyptian healthcare billing, prepaid session model, RTL/bidirectional layout, walk-in clinic operations in Middle East

### Tertiary (LOW confidence — needs validation during implementation)
- html5-qrcode library — last updated 2023; Safari iOS compatibility unverified
- Egyptian DST policy — historically volatile; `Africa/Cairo` IANA tzdata should handle it but hasn't been tested during a live transition
- Render free-tier uptime with keep-alive — theoretically works but not battle-tested under clinic workload patterns
- Twilio SMS delivery rates to Egyptian mobile numbers — costs documented (~$0.07-0.10/msg) but delivery reliability varies by carrier

---
*Research completed: 2026-04-27*
*Ready for roadmap: yes*
