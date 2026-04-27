# Life Sport

## What This Is

Life Sport is a full-stack web application that digitizes the daily operations of a physical therapy center in Egypt. It replaces paper-based patient tracking cards with a centralized MERN-stack platform serving three user roles: Admin/Receptionist, Physiotherapist, and Patient. The system covers 12 functional requirements (FR-01 through FR-12): patient registration with QR code generation, attendance check-in (QR and manual), flexible company billing contracts, admin-defined session limits, clinical note alerts, doctor visit note tracking, automated absence detection with SMS, treatment program management, an admin dashboard, and a read-only patient portal. Built with a strict MVC + Service Layer architecture (NFR-06.1), bilingual Arabic/English from day one, and deployed as a split stack: Vercel (frontend) + Render (backend, required for persistent Socket.IO and node-cron).

## Core Value

Every check-in decrements the session balance accurately and surfaces critical clinical information to the physiotherapist — no more miscounted sessions and no more missed patient alerts.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] FR-01: Patient registration with QR code generation, full profile, custom session limits
- [ ] FR-02: QR code check-in with offline queue sync and limit validation
- [ ] FR-03: Manual check-in with admin ID audit trail and limit validation
- [ ] FR-04: Flexible company contract management (custom package sizes, EGP pricing, multiple contracts per company)
- [ ] FR-05: Session balance with admin-defined per-patient limits (daily/weekly/monthly), low balance alert at ≤2
- [ ] FR-06: Clinical notes with severity levels (Info/Warning/Critical), popup on physio dashboard at check-in
- [ ] FR-07: Absence detector (daily cron, Africa/Cairo timezone, 2 consecutive missed sessions → alert + SMS via Twilio)
- [ ] FR-08: Doctor visit notes with mandatory acknowledgment before session proceeds
- [ ] FR-09: Treatment program management (modalities: MAGN, TENS, LASER, IR, MASSAGE, US with durations, active/inactive toggle)
- [ ] FR-10: Admin dashboard (today's check-ins, active alerts, zero-balance patients, monthly billing summary per company)
- [ ] FR-11: Phone-based authentication (Egyptian format 010x/011x/012x/015x + password), JWT 8h expiry, 5 failed attempts → 15min lockout
- [ ] FR-12: Read-only patient self-service portal (balance, attendance history, treatment, doctor visit notes)
- [ ] Self-pay patients with per-patient custom pricing
- [ ] Balance top-up (admin chooses: add on top or reset to new total)
- [ ] Bilingual UI: Arabic (RTL, default) + English with react-i18next and dynamic dir toggle
- [ ] Offline QR check-in queue with sync on reconnection
- [ ] SMS alerts via Twilio for absence notifications
- [ ] NFR-01: Performance — QR check-in ≤1.5s, dashboard ≤2s, absence alert within 2h, ≥50 concurrent users
- [ ] NFR-02: Security — bcrypt 10 rounds, JWT ≤8h, HTTPS/TLS 1.2+, MongoDB encryption at rest, RBAC server-side, OWASP compliance (Helmet, mongo-sanitize)
- [ ] NFR-03: Reliability — ≥99% uptime (8AM-8PM Cairo), offline queue with sync, MongoDB Atlas daily backups 7-day retention
- [ ] NFR-04: Usability — Arabic+English, responsive ≥375px, contrast ≥4.5:1, keyboard-navigable, 30min training time
- [ ] NFR-05: Scalability — ≥5000 patients, 3-year attendance retention, branch_id reserved
- [ ] NFR-06: Maintainability — MVC enforced (logic in services only), ≥70% service test coverage, Postman API docs

### Out of Scope

- Multi-branch support — branch_id is reserved for future; current scope is single-branch only
- Real-time chat between physio and admin — not needed for clinical workflow
- Video content or media uploads beyond QR codes — storage/bandwidth concern
- Mobile native app — web-first, responsive design suffices
- OAuth/social login — phone + password is the only auth method
- Redis caching — defer to a future phase, dashboard pre-aggregation sufficient for small clinic scale
- Auto-discharge on zero balance — admin manually decides with system alerts
- Scheduled-day check-in restriction — schedule is for absence tracking only, patients can check in any day
- Rehab Captain as distinct role — same permissions as physio, just a title distinction

## Context

- CS347 course project at MSA University, due in 2-3 weeks, Waterfall methodology (requirements frozen per phase)
- Solo developer building the entire project end-to-end
- Small clinic: 1-3 receptionists, 2-5 physios, under 200 patients
- Paper-based system currently causes: session count errors, lost/inaccessible data, and missed clinical alerts — all equally painful
- Egyptian healthcare context: many patients have no email or smartphone, so phone-based login is essential
- Billing is mixed: some patients are company-contracted (company pays), others are self-pay (custom per-patient price set by admin)
- Session balance is manually entered by admin at registration (not auto-derived from contract)
- On-hold patients can still check in (system warns but allows)
- Discharged status is admin-manual with system alerts at zero balance
- Physio sees a full digital patient card at check-in (balance, history, notes, treatment program — not just alerts)
- Excused absences by admin do not count toward consecutive absence detection; alerts suppressed for On Hold/Discharged patients

### Architecture

- MERN stack: MongoDB Atlas, Express.js 4.x, React 18 + Vite 5, Mongoose 8.x
- Backend: strict MVC + Service Layer (BaseService → all service classes inherit). No business logic in routes/controllers
- Frontend: Atomic Design (Atoms → Molecules → Organisms → Pages), Redux Toolkit for state, React Hook Form for forms
- Real-time: EventBus (Observer pattern) → Socket.IO for alert push to dashboards
- Offline: offlineQueue.js queues check-ins during outage, syncs on reconnect
- Cron: node-cron daily absence checker (Africa/Cairo timezone)
- i18n: react-i18next with ar.json/en.json, Arabic default (RTL), dynamic dir toggle
- Security middleware chain: cors → helmet → json → sanitize → rateLimiter → auth → routes → errorHandler
- Design patterns: MVC, Service Layer, Singleton (db, eventBus), Observer (EventBus → Socket.IO), Strategy (AttendanceService.checkIn method), Middleware Chain, Factory (test data), Component Composition

### Tech Stack Summary

| Layer | Technologies |
|-------|-------------|
| Frontend | React 18, Vite 5, Tailwind CSS 3, Redux Toolkit 2, React Router DOM 6, Axios, react-i18next 14, html5-qrcode 2.x, Socket.IO Client 4.x, React Hook Form 7, date-fns 3 |
| Backend | Node.js ≥18, Express 4.x, Mongoose 8.x, jsonwebtoken 9.x, bcrypt 5.x, Socket.IO 4.x, node-cron 3.x, helmet 7.x, cors 2.x, express-mongo-sanitize 2.x, express-rate-limit 7.x, dotenv 16.x, morgan 1.x, multer 1.x |
| Database | MongoDB Atlas (cloud), Mongoose ODM, daily automated backups (7-day retention) |
| Testing | Jest, Supertest, MongoDB Memory Server, React Testing Library, Factory pattern (tests/factories/) |
| DevOps | Vercel (frontend), Render (backend, Frankfurt region), GitHub Actions CI, Docker Compose (optional local) |
| SMS | Twilio |

### Deployment Split

- **Frontend → Vercel**: Auto-deploys React/Vite on push to main. SPA rewrites in vercel.json
- **Backend → Render**: Persistent Node.js web service (Frankfurt, closest to Egypt). Required because Vercel's serverless functions shut down between requests, breaking Socket.IO persistent connections and node-cron 24/7 scheduling
- **Database → MongoDB Atlas**: Free tier, encrypted at rest, daily backups

### MongoDB Collections

| Collection | Maps to |
|-----------|---------|
| users | FR-11 (Admin, Physio, Patient login) |
| patients | FR-01, FR-05 |
| attendance_records | FR-02, FR-03 |
| companies | FR-04 |
| clinical_notes | FR-06 |
| doctor_visit_notes | FR-08 |
| treatment_programs | FR-09 |
| alerts | FR-07 (absence), FR-05 (low balance) |

### Project Structure

- Monorepo: `client/` (React + Vite) + `server/` (Express) + `tests/` + `docs/` + `diagrams/`
- Server: `src/config/`, `src/models/`, `src/services/`, `src/controllers/`, `src/routes/`, `src/middleware/`, `src/utils/`, `src/jobs/`, `src/sockets/`
- Client: `src/i18n/`, `src/store/`, `src/services/`, `src/hooks/`, `src/components/` (atoms/molecules/organisms), `src/pages/` (auth/admin/physio/patient/shared)
- Tests: `tests/factories/`, `tests/unit/`, `tests/integration/`, `tests/components/`

## Constraints

- **Timeline**: 2-3 weeks — CS347 course deadline, must prioritize ruthlessly
- **Team Size**: Solo developer — entire project end-to-end
- **Tech Stack**: MERN (MongoDB Atlas, Express.js, React + Vite) — course requirement
- **Architecture**: Strict MVC + Service Layer enforced — no business logic in routes/controllers (NFR-06.1)
- **Deployment**: Vercel (frontend) + Render (backend, Frankfurt region) — split required for Socket.IO + node-cron
- **Auth**: Phone-based only (Egyptian format 010x/011x/012x/015x) — no email, no OAuth
- **Bilingual**: Arabic RTL (default) + English from day one — i18n infrastructure is in current scope
- **SMS**: Twilio integration required in current scope for absence alerts
- **Offline**: Must handle QR check-in offline with queue and sync — adds complexity
- **Scale**: Small clinic (under 200 patients) — no need for horizontal scaling yet
- **Budget**: Course project — minimize paid service usage (Twilio trial credits, Render free tier, MongoDB Atlas free tier)
- **Test Coverage**: ≥70% service layer unit tests (NFR-06.2)
- **Methodology**: Waterfall — requirements frozen per phase before development begins

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Phone-based auth (no email) | Egyptian patients often lack email | — Pending |
| Admin-defined session limits (no hardcoded caps) | ACL rehab patients need custom limits (e.g. 2/day, 6/week) | — Pending |
| Offline QR queue with sync | Clinic internet can drop; check-in must still work | — Pending |
| Twilio for SMS | Well-documented, international, free trial credits | — Pending |
| Manual balance entry (not auto from contract) | Admin needs flexibility; contract is reference not rule | — Pending |
| Admin chooses add-on-top or reset on renewal | Different companies/patients need different renewal behavior | — Pending |
| On-hold = warn but allow check-in | Practical flexibility; admin can still discharge if needed | — Pending |
| Bilingual from current scope | Arabic is primary language for Egyptian clinic staff | — Pending |
| EventBus + Socket.IO for alerts | Decoupled architecture; alerts push in real-time | — Pending |
| Vercel (frontend) + Render (backend) | Vercel serverless breaks Socket.IO and node-cron; Render provides persistent process | — Pending |
| Strict MVC + Service Layer | NFR-06.1 course requirement; all business logic in service classes | — Pending |
| Strategy pattern for check-in | QR and Manual share one AttendanceService.checkIn(method) entry point | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-04-27 after initialization*
