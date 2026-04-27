# Requirements: Life Sport

**Defined:** 2026-04-27
**Core Value:** Every check-in decrements the session balance accurately and surfaces critical clinical information to the physiotherapist — no more miscounted sessions and no more missed patient alerts.

## Current Requirements

Requirements for initial release. Each maps to roadmap phases.

### Authentication

- [x] **AUTH-01**: User can log in with Egyptian phone number (010x/011x/012x/015x + 8 digits) and password
- [x] **AUTH-02**: System issues JWT token with role claim (admin/physio/patient) and 8-hour expiry
- [x] **AUTH-03**: System performs refresh token rotation on every new session
- [x] **AUTH-04**: System locks account for 15 minutes after 5 consecutive failed login attempts
- [x] **AUTH-05**: System redirects user to role-specific dashboard after login (admin → admin dashboard, physio → physio dashboard, patient → patient portal)
- [x] **AUTH-06**: Admin can create staff accounts (admin, physio) with phone number and password
- [x] **AUTH-07**: Admin sets patient phone number and initial password during patient registration
- [x] **AUTH-08**: Admin can reset any user's password at any time
- [x] **AUTH-09**: All API endpoints enforce role-based access control server-side

### Patient Management

- [ ] **PAT-01**: Admin can register a patient with full profile (name, phone, address, age, job, referring doctor, injury description)
- [ ] **PAT-02**: System generates a unique printable QR code upon patient registration
- [ ] **PAT-03**: Admin can link a patient to a company contract during registration
- [ ] **PAT-04**: Admin can set custom session limits per patient (max/day, max/week, max/month) — no hardcoded system cap
- [ ] **PAT-05**: Admin can set patient's weekly schedule (e.g. Mon/Wed/Fri) for absence tracking
- [ ] **PAT-06**: System warns admin if phone number already exists but allows registration with confirmation
- [ ] **PAT-07**: Admin can set self-pay pricing per patient (for patients not linked to a company)
- [ ] **PAT-08**: Admin can add sessions to patient balance (choose: add on top of remaining, or reset to new total)
- [ ] **PAT-09**: System creates low balance alert when patient balance reaches ≤2 sessions
- [ ] **PAT-10**: Admin can change patient status (active/on_hold/discharged)
- [ ] **PAT-11**: System warns but allows check-in for on-hold patients
- [ ] **PAT-12**: System alerts admin when patient balance reaches zero (no auto-discharge)

### Attendance & Check-in

- [ ] **CHK-01**: Receptionist can scan patient QR code using device camera to check in
- [ ] **CHK-02**: System validates admin-defined session limits (daily/weekly/monthly) before recording check-in
- [ ] **CHK-03**: System decrements patient session balance by 1 using atomic operation (findOneAndUpdate + $inc)
- [ ] **CHK-04**: System records attendance with timestamp and method (QR/manual)
- [ ] **CHK-05**: System blocks check-in when balance is zero or admin-defined limit is reached, and notifies admin
- [ ] **CHK-06**: Admin can search patient by name or phone and check in manually
- [ ] **CHK-07**: System flags manual check-ins with admin's user ID for audit trail
- [ ] **CHK-08**: System displays warning (but allows check-in) when daily limit is reached
- [ ] **CHK-09**: System queues check-in in IndexedDB when network is unavailable and syncs when connection restores
- [ ] **CHK-10**: System emits check-in event via EventBus to trigger clinical note and doctor visit note display

### Company & Billing

- [ ] **BIL-01**: Admin can register a company with name and contact person
- [ ] **BIL-02**: Admin can create contracts with custom package size (any number) and price per session in EGP
- [ ] **BIL-03**: Same company can have multiple contracts with different package sizes
- [ ] **BIL-04**: Existing purchased packages retain original price when contract is updated
- [ ] **BIL-05**: Admin dashboard shows monthly billing summary per company

### Clinical Notes

- [ ] **CLN-01**: Admin or physio can attach clinical note to patient profile with severity level (Info/Warning/Critical)
- [ ] **CLN-02**: Active clinical notes appear as popup on physio dashboard when patient checks in
- [ ] **CLN-03**: Physio can acknowledge clinical note popup
- [ ] **CLN-04**: Clinical note stays active until manually deactivated by admin or physio

### Doctor Visit Notes

- [ ] **DOC-01**: Admin can record doctor visit note (visit date, doctor type: orthopedic/personal physician/other, instructions)
- [ ] **DOC-02**: Doctor visit note appears as unread banner on physio and rehab captain dashboard at patient's next check-in
- [ ] **DOC-03**: Staff must explicitly acknowledge doctor visit note before proceeding with session
- [ ] **DOC-04**: Note remains flagged as unread until explicitly acknowledged (persists across multiple check-ins)
- [ ] **DOC-05**: Doctor visit notes (FR-08) and clinical notes (FR-06) are displayed in separate labeled sections

### Treatment Program

- [ ] **TRT-01**: Admin or physio can assign treatment modalities per patient (MAGN, TENS, LASER, IR, MASSAGE, US)
- [ ] **TRT-02**: Each modality has duration in minutes and active/inactive toggle
- [ ] **TRT-03**: Treatment program is displayed on physio dashboard at every check-in

### Absence Detection

- [ ] **ABS-01**: System checks attendance daily via cron job (Africa/Cairo timezone) against each patient's weekly schedule
- [ ] **ABS-02**: System creates admin dashboard alert when patient misses 2 consecutive scheduled sessions
- [ ] **ABS-03**: System sends SMS to patient's phone via Twilio on consecutive absence detection
- [ ] **ABS-04**: Admin can mark absence alert as "Contacted" or "Patient On Hold"
- [ ] **ABS-05**: Sessions marked "Excused Absence" by admin do not count toward consecutive absence
- [ ] **ABS-06**: Absence alerts are suppressed for patients with status "On Hold" or "Discharged"

### Real-Time Alerts

- [ ] **RTL-01**: System pushes clinical notes and doctor visit notes to physio dashboard via Socket.IO on check-in
- [ ] **RTL-02**: System pushes absence and low-balance alerts to admin dashboard via Socket.IO
- [ ] **RTL-03**: EventBus (Observer pattern) decouples business logic from Socket.IO push — services never import socket code

### Admin Dashboard

- [ ] **DASH-01**: Admin dashboard displays today's checked-in patients
- [ ] **DASH-02**: Admin dashboard displays all active alerts (absence, low balance, clinical notes, unread doctor visit notes)
- [ ] **DASH-03**: Admin dashboard displays patients with zero session balance
- [ ] **DASH-04**: Admin dashboard displays monthly billing summary per company
- [ ] **DASH-05**: Admin sees complete operational picture on a single page without sub-navigation

### Patient Portal

- [ ] **PRTL-01**: Patient can log in with phone number and password to view read-only dashboard
- [ ] **PRTL-02**: Patient dashboard displays remaining session balance
- [ ] **PRTL-03**: Patient dashboard displays full attendance history (dates, method QR/manual)
- [ ] **PRTL-04**: Patient dashboard displays current treatment program (modalities and durations)
- [ ] **PRTL-05**: Patient dashboard displays doctor visit notes entered by reception
- [ ] **PRTL-06**: Patient can only view their own data — no cross-patient access, no write operations
- [ ] **PRTL-07**: Patient login is blocked with "contact center" message if account is deactivated by admin

### Bilingual & Infrastructure

- [ ] **I18N-01**: System supports Arabic (RTL, default) and English with language toggle
- [ ] **I18N-02**: All labels, alerts, and dashboard content are fully translated in both languages
- [ ] **I18N-03**: HTML dir attribute toggles automatically (rtl for Arabic, ltr for English)
- [ ] **I18N-04**: Tailwind CSS uses logical properties (ms-/me-) not physical (ml-/mr-) for RTL compatibility
- [ ] **RESP-01**: All screens usable on screen width ≥375px
- [ ] **A11Y-01**: Text contrast ratio ≥4.5:1; all interactive elements keyboard-navigable

### Non-Functional Requirements

- [ ] **NFR-PERF-01**: QR check-in response time ≤1.5 seconds from scan to confirmation
- [ ] **NFR-PERF-02**: Dashboard page load time ≤2 seconds on 10 Mbps connection
- [ ] **NFR-PERF-03**: Absence alert generated within 2 hours of missed session window
- [ ] **NFR-PERF-04**: System handles ≥50 concurrent sessions without degradation
- [x] **NFR-SEC-01**: All passwords hashed with bcrypt minimum 10 salt rounds
- [ ] **NFR-SEC-02**: JWT expiry ≤8 hours; refresh token rotation
- [ ] **NFR-SEC-03**: All communication over HTTPS/TLS 1.2 or higher
- [ ] **NFR-SEC-04**: Patient data in MongoDB Atlas with encryption at rest
- [ ] **NFR-SEC-05**: Role-based access enforced server-side on every API endpoint
- [x] **NFR-SEC-06**: Every manual check-in and admin override logged with user ID, action, timestamp
- [ ] **NFR-SEC-07**: Protection against XSS, NoSQL injection, CSRF via Helmet.js and express-mongo-sanitize
- [ ] **NFR-REL-01**: ≥99% uptime during operating hours (8AM-8PM Cairo, UTC+2)
- [ ] **NFR-REL-02**: Manual check-in queued locally during outage; syncs on reconnect
- [ ] **NFR-REL-03**: MongoDB Atlas daily automated backups; 7-day retention
- [ ] **NFR-SCALE-01**: ≥5,000 patient records without degradation
- [ ] **NFR-SCALE-02**: Attendance logs retained for minimum 3 years
- [ ] **NFR-SCALE-03**: branch_id field reserved in Patient model for future multi-branch
- [ ] **NFR-MAINT-01**: MVC enforced — business logic only in service classes
- [ ] **NFR-MAINT-02**: ≥70% unit test coverage for service-layer functions
- [ ] **NFR-MAINT-03**: All endpoints in shared Postman collection, updated each phase

## Future Requirements

Deferred to future release. Tracked but not in current roadmap.

### Notifications

- **NOTF-01**: User receives in-app notifications for all alert types
- **NOTF-02**: Egyptian SMS provider integration (Connekta, Beem) as Twilio alternative for cost optimization
- **NOTF-03**: Admin can configure notification preferences per alert type

### Multi-Branch

- **BRNCH-01**: Multi-branch support using branch_id field
- **BRNCH-02**: Branch-specific patient lists and dashboards
- **BRNCH-03**: Cross-branch attendance tracking

### Advanced Reporting

- **RPT-01**: Formal invoice/statement generation per company
- **RPT-02**: Custom date range attendance reports
- **RPT-03**: Patient progress tracking with trend analysis

### Enhanced Features

- **ENH-01**: Redis caching for dashboard pre-aggregation
- **ENH-02**: Scheduled appointment booking (walk-in culture may shift)
- **ENH-03**: Accessibility audit with full WCAG 2.1 AA compliance
- **ENH-04**: Accessibility: 30-minute training time verification for new receptionist

## Out of Scope

| Feature | Reason |
|---------|--------|
| Real-time chat between physio and admin | Not needed for clinical workflow; adds significant complexity |
| Video content or media uploads beyond QR codes | Storage/bandwidth cost; not core to PT operations |
| Mobile native app | Web-first with responsive design; native app is a future enhancement |
| OAuth/social login | Phone + password is the only auth method for Egyptian context |
| Insurance claims automation | Egyptian market uses prepaid sessions, not insurance claims |
| HEP video library | Western PT feature; not relevant to Egyptian clinic model |
| Telehealth / virtual sessions | Not part of physical therapy center operations |
| Digital intake forms | Patients register in-person via reception |
| Online booking / self-scheduling | Walk-in culture; scheduling is for absence tracking only |
| AI documentation assistance | Overkill for current scope; adds significant complexity |
| Auto-discharge on zero balance | Admin manually decides with system alerts |
| Scheduled-day check-in restriction | Schedule is for absence tracking only; patients can check in any day |
| Rehab Captain as distinct role | Same permissions as physio; just a title distinction |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| AUTH-01 | Phase 1 | Complete |
| AUTH-02 | Phase 1 | Complete |
| AUTH-03 | Phase 1 | Complete |
| AUTH-04 | Phase 1 | Complete |
| AUTH-05 | Phase 1 | Complete |
| AUTH-06 | Phase 1 | Complete |
| AUTH-07 | Phase 1 | Complete |
| AUTH-08 | Phase 1 | Complete |
| AUTH-09 | Phase 1 | Complete |
| NFR-SEC-01 | Phase 1 | Complete |
| NFR-SEC-05 | Phase 1 | Pending |
| NFR-SEC-06 | Phase 1 | Complete |
| NFR-SEC-07 | Phase 1 | Pending |
| NFR-SCALE-03 | Phase 1 | Pending |
| I18N-01 | Phase 2 | Pending |
| I18N-02 | Phase 2 | Pending |
| I18N-03 | Phase 2 | Pending |
| I18N-04 | Phase 2 | Pending |
| RESP-01 | Phase 2 | Pending |
| A11Y-01 | Phase 2 | Pending |
| PAT-01 | Phase 3 | Pending |
| PAT-02 | Phase 3 | Pending |
| PAT-03 | Phase 3 | Pending |
| PAT-04 | Phase 3 | Pending |
| PAT-05 | Phase 3 | Pending |
| PAT-06 | Phase 3 | Pending |
| PAT-07 | Phase 3 | Pending |
| PAT-08 | Phase 3 | Pending |
| PAT-09 | Phase 3 | Pending |
| PAT-10 | Phase 3 | Pending |
| PAT-11 | Phase 3 | Pending |
| PAT-12 | Phase 3 | Pending |
| BIL-01 | Phase 3 | Pending |
| BIL-02 | Phase 3 | Pending |
| BIL-03 | Phase 3 | Pending |
| BIL-04 | Phase 3 | Pending |
| CHK-01 | Phase 4 | Pending |
| CHK-02 | Phase 4 | Pending |
| CHK-03 | Phase 4 | Pending |
| CHK-04 | Phase 4 | Pending |
| CHK-05 | Phase 4 | Pending |
| CHK-06 | Phase 4 | Pending |
| CHK-07 | Phase 4 | Pending |
| CHK-08 | Phase 4 | Pending |
| CHK-09 | Phase 4 | Pending |
| CHK-10 | Phase 4 | Pending |
| NFR-SEC-03 | Phase 4 | Pending |
| NFR-SEC-04 | Phase 4 | Pending |
| CLN-01 | Phase 5 | Pending |
| CLN-02 | Phase 5 | Pending |
| CLN-03 | Phase 5 | Pending |
| CLN-04 | Phase 5 | Pending |
| DOC-01 | Phase 5 | Pending |
| DOC-02 | Phase 5 | Pending |
| DOC-03 | Phase 5 | Pending |
| DOC-04 | Phase 5 | Pending |
| DOC-05 | Phase 5 | Pending |
| TRT-01 | Phase 5 | Pending |
| TRT-02 | Phase 5 | Pending |
| TRT-03 | Phase 5 | Pending |
| RTL-01 | Phase 6 | Pending |
| RTL-02 | Phase 6 | Pending |
| RTL-03 | Phase 6 | Pending |
| ABS-01 | Phase 6 | Pending |
| ABS-02 | Phase 6 | Pending |
| ABS-03 | Phase 6 | Pending |
| ABS-04 | Phase 6 | Pending |
| ABS-05 | Phase 6 | Pending |
| ABS-06 | Phase 6 | Pending |
| DASH-01 | Phase 7 | Pending |
| DASH-02 | Phase 7 | Pending |
| DASH-03 | Phase 7 | Pending |
| DASH-04 | Phase 7 | Pending |
| DASH-05 | Phase 7 | Pending |
| PRTL-01 | Phase 7 | Pending |
| PRTL-02 | Phase 7 | Pending |
| PRTL-03 | Phase 7 | Pending |
| PRTL-04 | Phase 7 | Pending |
| PRTL-05 | Phase 7 | Pending |
| PRTL-06 | Phase 7 | Pending |
| PRTL-07 | Phase 7 | Pending |
| BIL-05 | Phase 7 | Pending |
| NFR-PERF-01 | Phase 8 | Pending |
| NFR-PERF-02 | Phase 8 | Pending |
| NFR-PERF-03 | Phase 8 | Pending |
| NFR-PERF-04 | Phase 8 | Pending |
| NFR-SEC-02 | Phase 8 | Pending |
| NFR-REL-01 | Phase 8 | Pending |
| NFR-REL-02 | Phase 8 | Pending |
| NFR-REL-03 | Phase 8 | Pending |
| NFR-SCALE-01 | Phase 8 | Pending |
| NFR-SCALE-02 | Phase 8 | Pending |
| NFR-MAINT-01 | Phase 8 | Pending |
| NFR-MAINT-02 | Phase 8 | Pending |
| NFR-MAINT-03 | Phase 8 | Pending |

**Coverage:**
- current requirements: 95 total
- Mapped to phases: 95
- Unmapped: 0 ✓

---
*Requirements defined: 2026-04-27*
*Last updated: 2026-04-27 after roadmap creation*
