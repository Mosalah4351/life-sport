# Life Sport

## What This Is

Life Sport is a full-stack web application that digitizes the daily operations of a physical therapy center in Egypt. It replaces paper-based patient tracking cards with a centralized MERN-stack platform serving three user roles: Admin/Receptionist, Physiotherapist, and Patient. The system covers patient registration with QR code generation, attendance check-in (QR and manual), flexible company billing contracts, admin-defined session limits, clinical note alerts, doctor visit note tracking, automated absence detection with SMS, treatment program management, an admin dashboard, and a read-only patient portal.

## Core Value

Every check-in decrements the session balance accurately and surfaces critical clinical information to the physiotherapist — no more miscounted sessions and no more missed patient alerts.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Patient registration with QR code generation and full profile
- [ ] QR code check-in with offline queue sync
- [ ] Manual check-in with admin audit trail
- [ ] Flexible company contract management (custom package sizes, EGP pricing)
- [ ] Self-pay patients with per-patient custom pricing
- [ ] Session balance with admin-defined per-patient limits (daily/weekly/monthly)
- [ ] Balance top-up (admin chooses: add on top or reset to new total)
- [ ] Low balance alert (≤ 2 sessions remaining)
- [ ] Clinical notes with severity levels (Info/Warning/Critical), popup on physio dashboard
- [ ] Doctor visit notes with mandatory acknowledgment before session proceeds
- [ ] Absence detector (daily cron, Africa/Cairo timezone, 2 consecutive missed sessions → alert + SMS)
- [ ] Treatment program management (modalities with durations, active/inactive toggle)
- [ ] Admin dashboard (today's check-ins, active alerts, zero-balance patients, monthly billing summary)
- [ ] Read-only patient self-service portal (balance, history, treatment, visit notes)
- [ ] Phone-based authentication (Egyptian format 010x/011x/012x/015x + password)
- [ ] Bilingual UI: Arabic (RTL) + English with react-i18next
- [ ] SMS alerts via Twilio for absence notifications
- [ ] Offline QR check-in queue with sync on reconnection

### Out of Scope

- Multi-branch support — branch_id is reserved for future; v1 is single-branch only
- Real-time chat between physio and admin — not needed for clinical workflow
- Video content or media uploads beyond QR codes — storage/bandwidth concern
- Mobile native app — web-first, responsive design suffices
- OAuth/social login — phone + password is the only auth method
- Redis caching — defer to v2, dashboard pre-aggregation sufficient for small clinic scale
- Auto-discharge on zero balance — admin manually decides with system alerts
- Scheduled-day check-in restriction — schedule is for absence tracking only, patients can check in any day
- Rehab Captain as distinct role — same permissions as physio, just a title distinction

## Context

- This is a CS347 course project at MSA University, due in 2-3 weeks
- The center is a small clinic: 1-3 receptionists, 2-5 physios, under 200 patients
- Paper-based system currently causes: session count errors, lost/inaccessible data, and missed clinical alerts — all equally painful
- Egyptian healthcare context: many patients have no email or smartphone, so phone-based login is essential
- Billing is mixed: some patients are company-contracted (company pays), others are self-pay (custom per-patient price set by admin)
- Session balance is manually entered by admin at registration (not auto-derived from contract)
- On-hold patients can still check in (system warns but allows)
- Discharged status is admin-manual with system alerts at zero balance
- Physio sees a full digital patient card at check-in (balance, history, notes, treatment program — not just alerts)
- Architecture: MERN stack (MongoDB Atlas, Express.js, React + Vite) with Socket.IO for real-time alerts, EventBus (Observer pattern) for decoupled alert dispatching
- Design patterns: MVC with Service Layer, Singleton (db, eventBus), Strategy (check-in method), Middleware Chain (security), Factory (test data), Component Composition (Atomic Design for React)
- Deployment target: Render (auto-restart + health checks)
- NFR targets: QR check-in ≤ 1.5s, dashboard load ≤ 2s, ≥ 99% uptime (8AM-8PM Cairo), OWASP-compliant security, ≥ 70% service layer test coverage

## Constraints

- **Timeline**: 2-3 weeks — CS347 course deadline, must prioritize ruthlessly
- **Tech Stack**: MERN (MongoDB Atlas, Express.js, React + Vite) — course requirement
- **Deployment**: Render — free/starter tier, auto-restart, health checks
- **Auth**: Phone-based only (Egyptian format) — no email, no OAuth
- **Bilingual**: Arabic RTL + English from day one — i18n infrastructure is v1
- **SMS**: Twilio integration required in v1 for absence alerts
- **Offline**: Must handle QR check-in offline with queue and sync — adds complexity
- **Scale**: Small clinic (under 200 patients) — no need for horizontal scaling yet
- **Budget**: Course project — minimize paid service usage (Twilio trial credits, Render free tier)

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
| Bilingual from v1 | Arabic is primary language for Egyptian clinic staff | — Pending |
| EventBus + Socket.IO for alerts | Decoupled architecture; alerts push in real-time | — Pending |
| Render deployment | Matches NFR targets; free tier available | — Pending |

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
