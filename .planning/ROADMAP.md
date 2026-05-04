# Roadmap: Life Sport

## Overview

Life Sport digitizes a physical therapy clinic's daily operations — from patient registration through check-in, clinical alerting, and billing. The journey starts with a secure, bilingual foundation (auth + RTL + security), builds the data core (patients + companies + balance), enables the primary workflow (check-in with atomic balance decrement), layers clinical features and real-time alerts on top, adds automated absence detection, surfaces aggregation views (dashboard + portal), and finishes with non-functional hardening (performance, reliability, test coverage). Each phase delivers a verifiable capability that the next phase depends on.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Auth & Security Foundation** - Phone-based JWT auth, RBAC, security middleware chain (completed 2026-04-27)
- [x] **Phase 2: Bilingual Infrastructure** - RTL/LTR i18n, responsive layout, accessibility baseline (completed 2026-04-28)
- [x] **Phase 3: Patient & Company Data** - Patient registration, QR codes, company contracts, session balance, self-pay pricing (completed 2026-04-28)
- [x] **Phase 4: Check-in & Attendance** - QR scan, manual check-in, atomic balance decrement, session limits, offline queue (completed 2026-04-28)
- [x] **Phase 5: Clinical Features** - Clinical notes, doctor visit notes, treatment programs (completed 2026-04-30)
- [x] **Phase 6: Real-Time Alerts & Absence Detection** - Socket.IO push, EventBus, cron absence checker, SMS via Twilio (completed 2026-04-30)
- [x] **Phase 7: Dashboard & Patient Portal** - Admin dashboard, read-only patient self-service portal (completed 2026-05-02)
- [ ] **Phase 8: NFR Hardening** - Performance targets, reliability, scalability, 70% service test coverage, Postman docs

## Phase Details

### Phase 1: Auth & Security Foundation
**Goal**: Users can securely authenticate with phone numbers and access only their role-permitted features
**Depends on**: Nothing (first phase)
**Requirements**: AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05, AUTH-06, AUTH-07, AUTH-08, AUTH-09, NFR-SEC-01, NFR-SEC-05, NFR-SEC-06, NFR-SEC-07, NFR-SCALE-03
**Success Criteria** (what must be TRUE):
1. User can log in with Egyptian phone number and password, receiving a JWT with role claim
2. After 5 failed login attempts, account is locked for 15 minutes
3. Admin can create staff accounts and reset any user's password
4. API endpoints reject requests from users lacking the required role
5. All passwords are bcrypt-hashed; all manual admin actions are logged with user ID and timestamp

**Plans**: TBD

### Phase 2: Bilingual Infrastructure
**Goal**: The entire UI renders correctly in Arabic RTL (default) and English LTR with accessible, responsive layouts
**Depends on**: Phase 1
**Requirements**: I18N-01, I18N-02, I18N-03, I18N-04, RESP-01, A11Y-01
**Success Criteria** (what must be TRUE):
1. User can toggle between Arabic (RTL) and English (LTR) and see all labels, alerts, and content fully translated
2. HTML dir attribute and layout direction flip automatically on language switch
3. Pages are usable and correctly laid out on screen widths down to 375px
4. Text meets 4.5:1 contrast ratio and all interactive elements are keyboard-navigable

**Plans**: TBD

**UI hint**: yes

### Phase 3: Patient & Company Data
**Goal**: Admin can register patients with full profiles, QR codes, session balances, and link them to company contracts or self-pay pricing
**Depends on**: Phase 1, Phase 2
**Requirements**: PAT-01, PAT-02, PAT-03, PAT-04, PAT-05, PAT-06, PAT-07, PAT-08, PAT-09, PAT-10, PAT-11, PAT-12, BIL-01, BIL-02, BIL-03, BIL-04
**Success Criteria** (what must be TRUE):
1. Admin can register a patient with full profile and receive a printable QR code
2. Admin can set custom session limits (daily/weekly/monthly) and self-pay pricing per patient
3. Admin can top up patient balance by choosing "add on top" or "reset to new total"
4. Admin can register companies and create multiple contracts with different package sizes and EGP pricing
5. System creates alerts when patient balance reaches ≤2 or zero, and warns on duplicate phone or on-hold status

**Plans**: TBD

**UI hint**: yes

### Phase 4: Check-in & Attendance
**Goal**: Receptionists check patients in via QR scan or manual search, with session balance atomically decremented and limits enforced
**Depends on**: Phase 1, Phase 3
**Requirements**: CHK-01, CHK-02, CHK-03, CHK-04, CHK-05, CHK-06, CHK-07, CHK-08, CHK-09, CHK-10, NFR-SEC-03, NFR-SEC-04
**Success Criteria** (what must be TRUE):
1. Receptionist can scan a patient QR code with device camera to check in, or search by name/phone for manual check-in
2. System decrements session balance by 1 atomically and blocks check-in when balance is zero or limit reached
3. Manual check-ins are flagged with the admin's user ID for audit trail
4. System warns (but allows) check-in when daily limit is reached or patient is on-hold
5. Check-ins queue in browser storage when offline and sync successfully on reconnection

**Plans**: TBD

**UI hint**: yes

### Phase 5: Clinical Features
**Goal**: Staff can manage clinical notes, doctor visit notes, and treatment programs that surface to the physiotherapist at check-in
**Depends on**: Phase 3, Phase 4
**Requirements**: CLN-01, CLN-02, CLN-03, CLN-04, DOC-01, DOC-02, DOC-03, DOC-04, DOC-05, TRT-01, TRT-02, TRT-03
**Success Criteria** (what must be TRUE):
1. Admin or physio can attach clinical notes with severity levels (Info/Warning/Critical) to a patient profile
2. Active clinical notes pop up on physio dashboard when patient checks in, and physio can acknowledge them
3. Admin can record doctor visit notes that appear as unread banner at patient's next check-in and must be acknowledged before session proceeds
4. Doctor visit notes persist as unread across multiple check-ins until explicitly acknowledged, displayed separately from clinical notes
5. Admin or physio can assign treatment modalities with durations and active/inactive toggle, visible on physio dashboard at check-in

**Plans**: TBD

**UI hint**: yes

### Phase 6: Real-Time Alerts & Absence Detection
**Goal**: Critical alerts push to dashboards in real-time, and absent patients are detected daily with SMS notification
**Depends on**: Phase 4, Phase 5
**Requirements**: RTL-01, RTL-02, RTL-03, ABS-01, ABS-02, ABS-03, ABS-04, ABS-05, ABS-06
**Success Criteria** (what must be TRUE):
1. Clinical notes and doctor visit notes push to physio dashboard in real-time via Socket.IO on check-in
2. Absence and low-balance alerts push to admin dashboard in real-time via Socket.IO
3. System detects patients missing 2 consecutive scheduled sessions via daily cron and creates admin dashboard alert
4. System sends SMS to absent patient's phone via Twilio on consecutive absence detection
5. Admin can mark absence alerts as "Contacted" or "Patient On Hold"; excused absences and on-hold/discharged patients are excluded from counting

**Plans**: TBD

**UI hint**: yes

### Phase 7: Dashboard & Patient Portal
**Goal**: Admin sees a single-page operational command center; patients view their own data read-only
**Depends on**: Phase 5, Phase 6
**Requirements**: DASH-01, DASH-02, DASH-03, DASH-04, DASH-05, PRTL-01, PRTL-02, PRTL-03, PRTL-04, PRTL-05, PRTL-06, PRTL-07, BIL-05
**Success Criteria** (what must be TRUE):
1. Admin sees today's checked-in patients, active alerts, zero-balance patients, and monthly billing summary per company on a single page
2. Patient can log in with phone/password and view remaining session balance, full attendance history, current treatment program, and doctor visit notes
3. Patient can only view their own data — no cross-patient access and no write operations
4. Deactivated patient accounts are blocked from login with "contact center" message

**Plans**:
- [x] 07-01-dashboard-api.md
- [x] 07-02-rtk-query-integration.md
- [x] 07-03-dashboard-portal-ui.md

**UI hint**: yes

### Phase 8: NFR Hardening
**Goal**: System meets performance, reliability, scalability, and maintainability targets
**Depends on**: Phase 6, Phase 7
**Requirements**: NFR-PERF-01, NFR-PERF-02, NFR-PERF-03, NFR-PERF-04, NFR-SEC-02, NFR-REL-01, NFR-REL-02, NFR-REL-03, NFR-SCALE-01, NFR-SCALE-02, NFR-MAINT-01, NFR-MAINT-02, NFR-MAINT-03
**Success Criteria** (what must be TRUE):
1. QR check-in completes in ≤1.5s; dashboard loads in ≤2s; absence alert fires within 2h of missed session
2. System handles ≥50 concurrent sessions and ≥5,000 patient records without degradation
3. Service-layer unit test coverage reaches ≥70%; all endpoints documented in shared Postman collection
4. MongoDB Atlas daily backups configured with 7-day retention; manual check-in queues locally during outage

**Plans**: TBD

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Auth & Security Foundation | 5/5 | Complete   | 2026-04-27 |
| 2. Bilingual Infrastructure | 3/3 | Complete   | 2026-04-28 |
| 3. Patient & Company Data | 4/4 | Complete   | 2026-04-28 |
| 4. Check-in & Attendance | 4/4 | Complete   | 2026-04-28 |
| 5. Clinical Features | 3/3 | Complete | 2026-04-30 |
| 6. Real-Time Alerts & Absence Detection | 6/6 | Complete | 2026-04-30 |
| 7. Dashboard & Patient Portal | 3/3 | Complete | 2026-05-02 |
| 8. NFR Hardening | 0/? | Not started | - |
