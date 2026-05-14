# Life Sport — Software Requirements Specification
## Complete Requirements Document

---

# Introduction Section

## System Purpose

The Life Sport system is a comprehensive physical therapy center management platform designed to digitize and streamline the daily operations of a physical therapy clinic in Egypt. The system replaces traditional paper-based patient tracking cards with a centralized, web-based platform that serves multiple user roles including administrators, receptionists, physiotherapists, and patients. The primary purpose is to ensure accurate session balance tracking, facilitate efficient check-in processes, manage company billing contracts, provide clinical note management, and enable automated absence detection with SMS notifications.

## Document Purpose

This Software Requirements Specification (SRS) document serves as the complete master reference for all functional and non-functional requirements of the Life Sport system. It is written using waterfall methodology where requirements are frozen per phase before development begins. This document is intended for use by developers, testers, project managers, and stakeholders to understand exactly what the system must do and how it should behave.

## Requirement Format

Each requirement in this document follows the format prescribed by Stephen Withall's *Software Requirement Patterns* (Microsoft Press, 2007), Chapter 2. Each requirement is presented as a table with four fields:

- **ID**: Unique identifier (e.g. `FR-AUTH-01` for functional, `NFR-PERF-01` for non-functional)
- **Summary**: A 2–6 word noun phrase naming the requirement
- **Priority**: Must Have, Should Have, or Could Have (MoSCoW classification)
- **Definition**: One or more formal "shall" statements in continuous prose, constituting the complete formal specification of the requirement. All normal behaviour, error conditions, constraints, and measurable limits are expressed here using "shall" and "If…, the system shall…" constructions.

## Glossary

This glossary defines all domain-specific and technical terms used in this document. It is intended for readers who may be unfamiliar with physical therapy clinic operations or with the technical stack chosen for this system. Terms are listed alphabetically. Where a term has a restricted meaning within this document that differs from common usage, that restriction is stated explicitly. Readers should refer to this glossary whenever a term's meaning is unclear; no business or technical term is so obvious that everyone knows it.

- **ACL**: Anterior Cruciate Ligament — a common knee ligament injury that frequently requires supervised physical therapy rehabilitation.
- **bcrypt**: A password-hashing function that applies a cost factor (rounds) to slow down brute-force attacks. This system uses 10 rounds.
- **Check-in**: The process of recording a patient's attendance at the therapy center for a single therapy session. A check-in decrements the patient's session balance by one.
- **Clinical Note**: An internal staff observation or instruction about a patient's treatment plan, visible only to clinic staff (not the patient portal). Has severity: info, warning, or critical.
- **Company Contract**: A billing agreement between the therapy center and a sponsoring company or insurer, defining package size (number of sessions) and price per session in EGP.
- **Doctor Visit Note**: An external medical instruction recorded on behalf of a patient following a visit to a referring doctor or orthopedic surgeon. Must be acknowledged by a physiotherapist before the patient's next session.
- **EGP**: Egyptian Pound — the currency used for all monetary values in this system.
- **JWT**: JSON Web Token — an open standard (RFC 7519) for representing claims securely between parties. Used for stateless user authentication.
- **MAGN**: Magnetic therapy — a physical therapy treatment modality.
- **Modality**: A single type of physical therapy treatment. The supported modalities are: MAGN, TENS, LASER, IR, MASSAGE, US.
- **Override**: An administrative action by an admin user to bypass a normal system restriction (e.g., session limit) during check-in. All overrides are logged.
- **Patient Portal**: The self-service web dashboard accessible to patients. It is read-only for all data except the patient's own password.
- **QR Code**: A Quick Response matrix barcode generated from a patient's database ID, used for rapid camera-based check-in at reception.
- **Session Balance**: The number of pre-paid therapy sessions remaining for a patient. Decremented by one on each successful check-in.
- **TENS**: Transcutaneous Electrical Nerve Stimulation — a physical therapy treatment modality.
- **Treatment Program**: The full set of therapy modalities prescribed for a patient, each with a type and duration in minutes.

## References

The following sources were consulted during the preparation of this document. Each entry includes a reference number, title, author(s), version/date, and location.

| Ref | Title | Author / Publisher | Version / Date | Location |
|-----|-------|--------------------|----------------|----------|
| [R01] | Software Requirement Patterns | Stephen Withall, Microsoft Press | First Edition, 2007 | ISBN 978-0-7356-2398-5 |
| [R02] | Egyptian Mobile Number Formatting Rules | National Telecom Regulatory Authority (NTRA), Egypt | Current as of 2026 | https://www.ntra.gov.eg |
| [R03] | IANA Time Zone Database — Africa/Cairo | IANA | Continuously updated | https://www.iana.org/time-zones |
| [R04] | MongoDB Atlas Documentation | MongoDB, Inc. | Current (2026) | https://www.mongodb.com/docs/atlas/ |
| [R05] | Vercel Platform Documentation | Vercel, Inc. | Current (2026) | https://vercel.com/docs |
| [R06] | Railway Platform Documentation | Railway Corp. | Current (2026) | https://docs.railway.app |
| [R07] | Twilio SMS API Documentation | Twilio, Inc. | Current (2026) | https://www.twilio.com/docs/sms |
| [R08] | OWASP Top Ten Project | OWASP Foundation | 2021 Edition | https://owasp.org/www-project-top-ten/ |
| [R09] | Web Content Accessibility Guidelines (WCAG) 2.1 | W3C | 5 June 2018 | https://www.w3.org/TR/WCAG21/ |
| [R10] | JSON Web Token (JWT) — RFC 7519 | M. Jones, J. Bradley, N. Sakimura (IETF) | May 2015 | https://datatracker.ietf.org/doc/html/rfc7519 |

## Document History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-05-14 | Life Sport Team | Initial comprehensive requirements document |
| 1.1 | 2026-05-15 | Life Sport Team | Added NFR body sections, use-case traceability, data dictionary; moved FR-PAT-14; clarified actor references; strengthened postconditions |
| 1.2 | 2026-05-15 | Life Sport Team | Added context diagram (Mermaid); added Infrastructures section; added state transition diagrams for Patient and Alert entities; expanded References with full bibliographic details; added glossary introduction; added rationale to FR-CHK-09, FR-DOC-04, NFR-MAIN-01; added NFR-PERF-05 (Throughput), NFR-FLEX-01 (Un-parochialness), NFR-FLEX-02 (Installability), NFR-FLEX-03 (Multiness); added measurable fit criteria to NFR-USAB-03 and NFR-SEC-07; updated Requirements Summary Table and MoSCoW counts |

---

# Context Section

## Scope

The following context diagram shows the system boundary, all user roles, and all external systems with which Life Sport interacts. Everything inside the boundary is the responsibility of this system; everything outside is not.

```mermaid
graph TB
    subgraph boundary["Life Sport System Boundary"]
        direction TB
        FE["Frontend\n(React / Vite\non Vercel)"]
        BE["Backend API\n(Node / Express\non Railway)"]
        DB[("MongoDB Atlas\nDatabase")]
        FE <-->|"REST + Socket.IO\n(HTTPS)"| BE
        BE <-->|"Mongoose ODM\n(TLS)"| DB
    end

    Admin["👤 Admin"]
    Receptionist["👤 Receptionist"]
    Physiotherapist["👤 Physiotherapist"]
    Patient["👤 Patient"]

    Twilio["📱 Twilio\nSMS Gateway\n(External)"]
    QRDevice["📷 QR Scanner\nDevice (Camera)"]

    Admin -->|"HTTPS"| FE
    Receptionist -->|"HTTPS"| FE
    Physiotherapist -->|"HTTPS"| FE
    Patient -->|"HTTPS"| FE
    QRDevice -->|"Camera feed\nto browser"| FE
    BE -->|"SMS API\n(HTTPS)"| Twilio
    Twilio -->|"SMS delivery"| Patient
```

The Life Sport system encompasses the following functional areas:

1. **Authentication and User Management**: Secure login system with role-based access control for four user types (admin, receptionist, physiotherapist, patient)
2. **Patient Management**: Complete patient lifecycle including registration, profile management, QR code generation, and status tracking
3. **Company and Contract Management**: Management of company/insurer profiles and customizable billing contracts
4. **Check-in System**: QR code scanning and manual check-in with session balance tracking and limit enforcement
5. **Session Balance and Limit Management**: Per-patient session balance tracking with admin-defined limits
6. **Clinical Notes System**: Internal clinical note management with severity levels and acknowledgment workflows
7. **Doctor Visit Notes**: External medical instruction tracking with acknowledgment requirements
8. **Treatment Program Management**: Modality assignment and duration management
9. **Alert System**: Multi-type alert system for absence, low balance, and clinical notifications
10. **Absence Detection**: Automated consecutive absence detection with SMS notifications
11. **Dashboard System**: Role-specific dashboards for admin, receptionist, and physiotherapist
12. **Patient Portal**: Self-service dashboard for patients to view their treatment information
13. **Attendance History**: Complete attendance record tracking with excused absence capability
14. **Audit Logging**: Comprehensive audit trail for manual check-ins and administrative overrides
15. **Offline Queue**: Check-in queuing for offline operation with automatic synchronization
16. **Real-time Updates**: Socket.IO-based real-time alert push to dashboards
17. **Bilingual Support**: Complete Arabic/English language support with RTL layout
18. **Security Features**: Rate limiting, account lockout, secure password storage, and JWT authentication

## Major Assumptions

1. The therapy center operates during business hours (8:00 AM – 8:00 PM Cairo time)
2. Patients have Egyptian mobile phone numbers for SMS notifications
3. The center has reliable internet connectivity during operating hours
4. Admin users are trusted to configure session limits appropriately
5. QR code scanning devices (smartphones/tablets) are available at reception
6. The system will be used by staff with basic computer literacy
7. Patient treatment schedules are predictable and recurring
8. Company billing contracts are negotiated on a per-contract basis
9. Clinical staff will acknowledge critical notes before treating patients
10. SMS notifications will be delivered reliably by the Twilio service

## Major Exclusions

### Scope Exclusions — Could Have (EXCLUDED-01 through EXCLUDED-15)

| ID | Title |
|----|-------|
| EXCLUDED-01 | Video conferencing or telehealth capabilities |
| EXCLUDED-02 | Integration with external electronic health record (EHR) systems |
| EXCLUDED-03 | Payment processing or credit card handling |
| EXCLUDED-04 | Inventory management for physical therapy equipment |
| EXCLUDED-05 | Staff scheduling or shift management |
| EXCLUDED-06 | Appointment booking or calendar management |
| EXCLUDED-07 | Insurance claims processing or submission |
| EXCLUDED-08 | Patient progress tracking or outcome measurement tools |
| EXCLUDED-09 | Integration with medical imaging systems (X-rays, MRIs) |
| EXCLUDED-10 | Multi-location or franchise management |
| EXCLUDED-11 | Mobile applications (native iOS/Android apps) |
| EXCLUDED-12 | Email notifications (SMS only) |
| EXCLUDED-13 | Social media integration |
| EXCLUDED-14 | Patient feedback or survey collection |
| EXCLUDED-15 | Integration with accounting or financial software |

## Key Business Entities

### Patient
Core entity representing an individual receiving physical therapy treatment. Contains personal information, contact details, treatment program, session balance, company/contract associations, and clinical notes.

**Life-Cycle of a Patient:**

```mermaid
stateDiagram-v2
    [*] --> active : Register patient\n(FR-PAT-01)
    active --> on_hold : Place on hold\n(FR-PAT-05)
    active --> discharged : Discharge\n(FR-PAT-05)
    on_hold --> active : Reactivate\n(FR-PAT-05)
    on_hold --> discharged : Discharge\n(FR-PAT-05)
    discharged --> [*]

    note right of active : Can check in.\nAbsence detection runs.
    note right of on_hold : Check-in blocked.\nAbsence detection paused.
    note right of discharged : Hidden from active lists.\nNo check-in or alerts.
```

### Company/Insurer
Business entity that sponsors patient treatments through billing contracts. Has contact information and multiple pricing contracts.

### Contract
Pricing agreement between a company and the therapy center. Defines package size (number of sessions) and price per session in Egyptian Pounds.

### User
System user account with authentication credentials and role assignment. Four roles: admin, receptionist, physiotherapist, patient.

### Attendance
Record of a patient's check-in for a therapy session. Includes timestamp, method (QR/manual), checking staff member, and override information.

### Clinical Note
Internal staff observation or instruction about a patient's treatment. Has severity level (info/warning/critical) and active/inactive status.

### Doctor Visit Note
External medical instruction from a patient's referring doctor. Includes visit date, doctor type, and instructions. Requires acknowledgment before next session.

### Alert
System-generated notification about important events. Types include absence, low balance, zero balance, and clinical alerts. Has active/acknowledged/resolved status.

**Life-Cycle of an Alert:**

```mermaid
stateDiagram-v2
    [*] --> active : System creates alert\n(FR-ALERT-01 to FR-ALERT-04)
    active --> acknowledged : Staff acknowledges\n(FR-ALERT-06)
    acknowledged --> resolved : Staff resolves\n(FR-ALERT-07)
    active --> resolved : Staff resolves directly\n(FR-ALERT-07)
    resolved --> archived : Auto-archive after 30 days\n(FR-ALERT-08)
    archived --> [*]

    note right of active : Shown prominently on dashboard.\nPushed via Socket.IO.
    note right of acknowledged : Still visible; visually distinguished.
    note right of resolved : Removed from active display.
    note right of archived : Retained in DB; not shown in UI.
```

### Treatment Program
Collection of therapy modalities prescribed for a patient. Each modality has type (MAGN, TENS, LASER, IR, MASSAGE, US), duration in minutes, and active/inactive status.

---

## Infrastructures

The following infrastructures are the underlying capabilities on which this system depends at run time. Each is a prerequisite for the requirements in the relevant functional areas; without them, those requirements cannot be satisfied. Formal requirements for each infrastructure are specified in the relevant NFR sections referenced below.

| Infrastructure | Description | Used By | NFR Reference |
|---|---|---|---|
| **MongoDB Atlas** | Cloud-hosted MongoDB database cluster (M0 free tier). Provides persistent storage for all system entities: patients, users, attendance, notes, alerts, contracts. Encryption at rest is enabled by default on Atlas. | All functional areas | NFR-SEC-04, NFR-SCALE-01, NFR-REL-03 |
| **JWT Authentication Library** | Stateless token-based authentication infrastructure (RFC 7519). Provides access tokens (8h) and refresh tokens (7d) with rotation. Supports role claims for RBAC. | FR-AUTH-01 through FR-AUTH-08, NFR-SEC-02 | NFR-SEC-02 |
| **Socket.IO** | Real-time bidirectional event communication library. Manages persistent WebSocket connections between server and browser clients, grouped by role-based rooms (admin room, physio room). | FR-REAL-01, FR-REAL-02, FR-DASH-11 | NFR-PERF-01 |
| **Twilio SMS API** | External cloud communications platform for sending SMS messages to patient Egyptian mobile numbers. Used exclusively for absence notifications (FR-ABSENCE-04). | FR-ABSENCE-04 | NFR-PERF-03 |
| **node-cron** | Server-side task scheduler for Node.js. Fires the daily absence detection job at 9:00 PM Africa/Cairo. | FR-ABSENCE-01 | NFR-PERF-03 |
| **Vercel (Frontend Hosting)** | Serverless deployment platform for the React/Vite frontend. Provides HTTPS termination, global CDN, and automatic TLS. | All frontend FRs | NFR-SEC-03, NFR-REL-01 |
| **Railway (Backend Hosting)** | Container-based deployment platform for the Node/Express backend. Provides persistent process hosting, environment variable management, and HTTPS termination. | All backend FRs | NFR-SEC-03, NFR-REL-01 |

---

# System Features and Use Case Mapping

| Use Case Name | Primary Actor | Related FRs | Priority |
|---------------|---------------|-------------|----------|
| Register Patient | Admin, Receptionist | FR-PAT-01, FR-PAT-06, FR-PAT-07, FR-AUTH-07 | Must Have |
| Login to System | All Roles | FR-AUTH-01, FR-AUTH-04, FR-AUTH-08 | Must Have |
| Check-in Patient (QR) | Receptionist | FR-CHK-01, FR-CHK-03, FR-CHK-04, FR-CHK-05, FR-CHK-06, FR-CHK-08, FR-CHK-09, FR-CHK-10, FR-CHK-11 | Must Have |
| Check-in Patient (Manual) | Receptionist | FR-CHK-02, FR-CHK-03, FR-CHK-04, FR-CHK-05, FR-CHK-06, FR-CHK-08, FR-CHK-09, FR-CHK-10, FR-AUDIT-01 | Must Have |
| View Patient Profile | Admin, Receptionist, Physiotherapist, Patient | FR-PAT-02, FR-PAT-04, FR-PAT-11, FR-PAT-12 | Must Have |
| Update Patient Profile | Admin, Receptionist | FR-PAT-03, FR-PAT-05, FR-PAT-08, FR-PAT-09, FR-PAT-10 | Must Have |
| Manage Company Contract | Admin | FR-COMP-01, FR-COMP-02, FR-COMP-03, FR-COMP-04, FR-COMP-05, FR-COMP-06 | Must Have |
| Assign Patient Contract | Admin, Receptionist | FR-COMP-07, FR-COMP-08 | Must Have |
| Create Clinical Note | Admin, Physiotherapist | FR-CLN-01, FR-CLN-05, FR-ALERT-04 | Must Have |
| Acknowledge Clinical Note | Physiotherapist | FR-CLN-03 | Must Have |
| Create Doctor Visit Note | Admin, Receptionist | FR-DOC-01 | Must Have |
| Acknowledge Doctor Note | Physiotherapist, Admin | FR-DOC-03, FR-DOC-04 | Must Have |
| Manage Treatment Program | Admin, Physiotherapist | FR-TREAT-01, FR-TREAT-02, FR-TREAT-03 | Must Have |
| Override Check-in Restrictions | Admin | FR-CHK-07, FR-AUDIT-01 | Must Have |
| Record Excused Absence | Admin, Receptionist | FR-CHK-12 | Must Have |
| View Attendance History | Admin, Receptionist, Physiotherapist, Patient | FR-CHK-13, FR-ABSENCE-07 | Must Have |
| View Admin Dashboard | Admin, Receptionist | FR-DASH-01, FR-DASH-02, FR-DASH-03, FR-DASH-04, FR-DASH-05, FR-DASH-06, FR-DASH-11, FR-DASH-12 | Must Have |
| View Physio Dashboard | Physiotherapist | FR-DASH-07, FR-DASH-08, FR-DASH-09, FR-DASH-10, FR-DASH-11, FR-DASH-12 | Must Have |
| View Patient Portal | Patient | FR-PORTAL-01, FR-PORTAL-02, FR-PORTAL-03, FR-PORTAL-04, FR-PORTAL-05, FR-PORTAL-06, FR-PORTAL-08, FR-PORTAL-09 | Must Have |
| Change Password | All Roles | FR-AUTH-05, FR-PORTAL-07 | Must Have |
| Reset User Password | Admin | FR-AUTH-06 | Must Have |
| Create Staff Account | Admin | FR-AUTH-09, FR-AUTH-10, FR-AUTH-11, FR-AUTH-12 | Must Have |
| Manage Alerts | Admin, Physiotherapist | FR-ALERT-05, FR-ALERT-06, FR-ALERT-07, FR-ALERT-08, FR-ALERT-09, FR-ALERT-10 | Must Have |
| View Audit Logs | Admin | FR-AUDIT-02, FR-AUDIT-03 | Must Have |
| Sync Offline Check-ins | System (Automated) | FR-CHK-14, FR-CHK-15, FR-OFFLINE-01, FR-OFFLINE-02, FR-OFFLINE-03 | Must Have |
| Process Absence Detection | System (Automated) | FR-ABSENCE-01, FR-ABSENCE-02, FR-ABSENCE-03, FR-ABSENCE-04, FR-ABSENCE-05, FR-ABSENCE-06 | Must Have |
| Switch Language | All Roles | FR-I18N-01, FR-I18N-02, FR-I18N-03, FR-DASH-12, FR-PORTAL-08 | Must Have |

---

# Functional Area Sections

## Authentication and User Management (FR-AUTH)

### FR-AUTH-01: User Login with Phone and Password

| Field | Detail |
|---|---|
| **ID** | FR-AUTH-01 |
| **Summary** | Phone and password login |
| **Priority** | Must Have |
| **Definition** | The system shall allow users to authenticate by submitting an Egyptian phone number in the format `^01[0-2,5]\d{8}$` and a password. The system shall validate the phone number against this regex and reject non-matching values with HTTP 400 Bad Request. Upon valid credentials, the system shall issue a JWT access token with an 8-hour expiry and a rotating refresh token, then redirect the user to their role-specific dashboard. If the credentials are incorrect, the system shall return HTTP 401 Unauthorized with the message "Invalid credentials". If the account is locked, the system shall return HTTP 423 Locked with a Retry-After header indicating when the lock expires. If the account is inactive (active = false), the system shall return HTTP 403 Forbidden with the message "Account deactivated. Contact admin". If a phone number field is submitted empty, the system shall return HTTP 400 with "Phone number required". When a user account exists and is active, the system shall verify the password using bcrypt comparison, check if the account is locked, and upon successful authentication redirect the user to their role-specific dashboard. |

### FR-AUTH-02: JWT Access Token Refresh

| Field | Detail |
|---|---|
| **ID** | FR-AUTH-02 |
| **Summary** | JWT access token refresh |
| **Priority** | Must Have |
| **Definition** | The system shall allow refreshing of expired access tokens using a valid refresh token. When a client sends a refresh token, the system shall validate the refresh token, issue a new access token with 8-hour expiry, issue a new refresh token, and invalidate the old refresh token. If the refresh token is invalid or expired, the system shall require the user to re-authenticate. If the refresh token is reused (already used), the system shall reject it and force full re-authentication. |

### FR-AUTH-03: User Logout and Session Termination

| Field | Detail |
|---|---|
| **ID** | FR-AUTH-03 |
| **Summary** | User logout and session termination |
| **Priority** | Must Have |
| **Definition** | When a user is logged in with a valid session and clicks logout, the system shall invalidate their refresh token and clear the session data. Access tokens shall remain valid until expiry but cannot be renewed. If the refresh token is already invalid, the logout shall proceed idempotently. The system shall redirect the client to the login page. |

### FR-AUTH-04: Failed Login Account Lockout

| Field | Detail |
|---|---|
| **ID** | FR-AUTH-04 |
| **Summary** | Failed login account lockout |
| **Priority** | Must Have |
| **Definition** | The system shall lock user accounts after 5 consecutive failed login attempts for a period of 15 minutes. When a failed login attempt occurs, the system shall increment the failed attempt counter for that user account. If the counter reaches 5, the system shall set a lockedUntil timestamp to the current time plus 15 minutes. Subsequent login attempts during the lockout period shall be rejected with a lockout message. A successful login shall reset the failed attempt counter to 0. Admin users can manually unlock accounts by resetting the password or directly modifying the user record. |

### FR-AUTH-05: Self-Service Password Change

| Field | Detail |
|---|---|
| **ID** | FR-AUTH-05 |
| **Summary** | Self-service password change |
| **Priority** | Must Have |
| **Definition** | When a user is logged in with a valid session, the system shall allow the user to change their password by providing their current password and a new password. The new password must be at least 8 characters long. The system shall validate the current password, hash the new password with bcrypt using 10 rounds, update the user record, and confirm the password change. If the current password is incorrect, the system shall display an error. If the new password is too short, the system shall display a validation error. If the user account is locked, password change shall not be allowed. |

### FR-AUTH-06: Admin Password Reset for Any User

| Field | Detail |
|---|---|
| **ID** | FR-AUTH-06 |
| **Summary** | Admin password reset |
| **Priority** | Must Have |
| **Definition** | When an admin is logged in with admin role, the system shall allow the admin to reset the password of any user account without knowing the current password. The admin shall set a new password directly. The system shall hash the new password with bcrypt using 10 rounds, update the user record, and confirm the password reset. Admin cannot reset their own password through this interface and must use self-service change instead. |

### FR-AUTH-07: Automatic Patient User Account Creation

| Field | Detail |
|---|---|
| **ID** | FR-AUTH-07 |
| **Summary** | Automatic patient account creation |
| **Priority** | Must Have |
| **Definition** | When an admin registers a new patient, the system shall automatically create a user account with "patient" role. The phone number shall become the username, and the password shall be set by the admin during registration. The system shall create a User record with the phone number, password, and role="patient", create a Patient record linked to the User, and generate a QR code. If the phone number already exists as a user account, registration shall fail with a duplicate error unless the admin forces creation. If patient account creation fails, the entire patient registration transaction shall be rolled back. |

### FR-AUTH-08: Role-Based Dashboard Routing

| Field | Detail |
|---|---|
| **ID** | FR-AUTH-08 |
| **Summary** | Role-based dashboard routing |
| **Priority** | Must Have |
| **Definition** | When a user is successfully authenticated with a valid JWT token, the system shall route the user to their role-specific dashboard based on the role claim in the JWT token. Admin and receptionist users shall route to the admin dashboard, physiotherapists shall route to the physio dashboard, and patients shall route to the patient portal. If the role is unrecognized (not admin, receptionist, physio, or patient), the system shall route to an error page with "Invalid user role" message and 403 Forbidden status. If the token is malformed or missing required claims, the system shall redirect to the login page with "Invalid token" message. If the token is invalid or missing, the system shall redirect to the login page with 401 Unauthorized status. If the token is expired, the system shall redirect to the login page with "Session expired" message. |

### FR-AUTH-09: Admin Staff Account Creation

| Field | Detail |
|---|---|
| **ID** | FR-AUTH-09 |
| **Summary** | Admin staff account creation |
| **Priority** | Must Have |
| **Definition** | When an admin is logged in with admin role, the system shall allow the admin to create staff accounts for receptionists and physiotherapists. The admin shall specify the staff member's phone number, name, initial password, and role. The system shall validate that the phone matches the Egyptian format regex `^01[0-2,5]\d{8}$`, check for duplicate phone numbers, create a User record, and confirm staff creation. If the phone number already exists, the system shall display a duplicate error. Admin cannot create other admin accounts for security reasons (only one admin). |

### FR-AUTH-10: Staff Account Information Update

| Field | Detail |
|---|---|
| **ID** | FR-AUTH-10 |
| **Summary** | Staff account information update |
| **Priority** | Must Have |
| **Definition** | When an admin is logged in with admin role and a staff account exists, the system shall allow the admin to update staff account information including name and role. The phone number field shall be read-only and cannot be modified to maintain audit trail. The system shall validate changes including non-negative limits, valid company/contract, and required fields, update the User record, and confirm the update. |

### FR-AUTH-11: Staff Account List View

| Field | Detail |
|---|---|
| **ID** | FR-AUTH-11 |
| **Summary** | Staff account list view |
| **Priority** | Must Have |
| **Definition** | When an admin is logged in with admin role, the system shall allow the admin to view a list of all staff accounts including their names, phone numbers, roles, and active status. The system shall query all User records with role != 'patient' and display the staff list with name, phone, role, and active status. |

### FR-AUTH-12: Staff Account Activation and Deactivation

| Field | Detail |
|---|---|
| **ID** | FR-AUTH-12 |
| **Summary** | Staff account activation/deactivation |
| **Priority** | Should Have |
| **Definition** | When an admin is logged in with admin role and a staff account exists, the system shall allow the admin to activate or deactivate staff accounts. Deactivated accounts shall not be able to log in. The system shall update the User record active field and confirm the status change. Admin cannot deactivate their own account to prevent self-lockout. |

## Patient Management (FR-PAT)

### FR-PAT-01: New Patient Registration

| Field | Detail |
|---|---|
| **ID** | FR-PAT-01 |
| **Summary** | New patient registration |
| **Priority** | Must Have |
| **Definition** | When an admin or receptionist is logged in, the system shall allow registration of a new patient with personal information, contact details, medical background, company/contract association, session limits, weekly schedule, and initial password. The system shall automatically create a user account and generate a unique QR code. The system shall validate that the phone matches the Egyptian format regex `^01[0-2,5]\d{8}$`, check for duplicate phone in the User collection, validate that required fields are present and non-empty (name, phone, age are required), validate that session limits are non-negative integers, create a User account with patient role and hashed password, create a Patient record with all data, generate a QR code from the patient ID, and display confirmation with the QR code for printing. If the phone number already exists, the system shall display a duplicate warning with existing patient info and allow the admin to choose to force creation (overwrite existing user) or cancel registration. If a company is selected but no active contract exists, the system shall prompt the admin to create a contract first. If self-pay price is selected without a company, the system shall set the selfPayPrice field. If required fields are missing, the system shall display validation errors with 400 Bad Request status. If the phone format is invalid, the system shall display "Invalid phone format" with 400 status. If patient registration fails, the transaction shall be rolled back and an error displayed with 500 status. If the password is less than 8 characters, the system shall display "Password must be at least 8 characters" with 400 status. |

### FR-PAT-02: Patient Profile Detailed View

| Field | Detail |
|---|---|
| **ID** | FR-PAT-02 |
| **Summary** | Patient profile detailed view |
| **Priority** | Must Have |
| **Definition** | When an admin, receptionist, or physiotherapist is logged in and a patient exists, the system shall allow authorized staff to view the patient's complete profile including personal information, contact details, medical background, company/contract information, session balance, session limits, weekly schedule, treatment program, clinical notes, doctor visit notes, and attendance history. The system shall retrieve the Patient record, populate related data (company, contract, attendance, notes), and display the complete patient profile. If the patient does not exist, the system shall display "patient not found" error with 404 Not Found status. |

### FR-PAT-03: Patient Profile Information Update

| Field | Detail |
|---|---|
| **ID** | FR-PAT-03 |
| **Summary** | Patient profile information update |
| **Priority** | Must Have |
| **Definition** | When an admin or receptionist is logged in and a patient exists, the system shall allow updating of patient profile information including address, age, job, referring doctor, injury description, company/contract association, session limits, and weekly schedule. The phone number field shall be read-only and cannot be changed to maintain data integrity. The system shall validate changes including non-negative limits, valid company/contract, and required fields, update the Patient record, and confirm the update. Changing company requires reassigning contract. |

### FR-PAT-04: Patient List with Search and Filter

| Field | Detail |
|---|---|
| **ID** | FR-PAT-04 |
| **Summary** | Patient list with search and filter |
| **Priority** | Must Have |
| **Definition** | When an admin or receptionist is logged in, the system shall allow authorized staff to view a list of all patients with search by name or phone number. The list shall display patient name, phone, status, session balance, and company. Pagination shall handle large patient lists. The system shall query Patient records, display the patient list with summary information, and filter the list based on search. Users can click on a patient to view the detailed profile. If the search returns no results, the system shall display "no patients found" message. |

### FR-PAT-05: Patient Status Change

| Field | Detail |
|---|---|
| **ID** | FR-PAT-05 |
| **Summary** | Patient status change |
| **Priority** | Must Have |
| **Definition** | When an admin or receptionist is logged in and a patient exists, the system shall allow changing the patient's status between active, on_hold, and discharged. Active patients can check in normally. On hold patients shall be blocked from check-in. Discharged patients shall be inactive and hidden from active lists. The system shall update the Patient record status field and confirm the status change. Discharged patients shall be excluded from absence detection. On hold patients shall be excluded from absence detection. |

### FR-PAT-06: Duplicate Phone Number Detection

| Field | Detail |
|---|---|
| **ID** | FR-PAT-06 |
| **Summary** | Duplicate phone number detection |
| **Priority** | Must Have |
| **Definition** | When an admin is registering a new patient, the system shall detect duplicate phone numbers. If a phone number already exists in the system, the system shall warn the admin and require confirmation before proceeding with forced creation. The system shall check User records for matching phone, display a duplicate warning with existing patient info if a match is found, and allow the admin to cancel or force creation. |

### FR-PAT-07: Patient QR Code Generation

| Field | Detail |
|---|---|
| **ID** | FR-PAT-07 |
| **Summary** | Patient QR code generation |
| **Priority** | Must Have |
| **Definition** | When a patient record is created successfully, the system shall generate a unique QR code for the patient. The QR code shall contain the patient's database ID and be used for quick check-in. The system shall generate the QR code from the patient ID using the qrcode library, convert the QR code to a data URL for display, save the QR code data URL to the Patient record, and display the QR code for printing. The QR code can be regenerated if needed. If QR code generation fails, patient registration shall still succeed but the QR code shall be null and can be regenerated later. |

### FR-PAT-08: Manual Session Balance Adjustment

| Field | Detail |
|---|---|
| **ID** | FR-PAT-08 |
| **Summary** | Manual session balance adjustment |
| **Priority** | Must Have |
| **Definition** | When an admin or receptionist is logged in and a patient exists, the system shall allow manual adjustment of the patient's session balance for adding sessions (payment received) or correcting errors. Adjustments shall be logged for audit purposes. The system shall update the Patient record sessionBalance, log the adjustment in the audit trail, and confirm the adjustment. Balance cannot be negative, and the system shall reject negative balance adjustments. |

### FR-PAT-09: Patient Session Limit Configuration

| Field | Detail |
|---|---|
| **ID** | FR-PAT-09 |
| **Summary** | Patient session limit configuration |
| **Priority** | Must Have |
| **Definition** | When an admin or receptionist is logged in and a patient exists, the system shall allow configuration of per-patient session limits for maximum sessions per day, per week, and per month. These limits shall be enforced during check-in. Limits are optional; if not set, no limit shall be enforced for that period. The system shall validate that limits are non-negative integers, update the Patient record limit fields, and confirm the limits. |

### FR-PAT-10: Patient Weekly Schedule Configuration

| Field | Detail |
|---|---|
| **ID** | FR-PAT-10 |
| **Summary** | Patient weekly schedule configuration |
| **Priority** | Must Have |
| **Definition** | When an admin or receptionist is logged in and a patient exists, the system shall allow configuration of the patient's weekly schedule by selecting which days of the week the patient is expected to attend. This schedule shall be used for absence detection. The system shall update the Patient record weeklySchedule array and confirm the schedule. |

### FR-PAT-11: Patient Search by Phone Number

| Field | Detail |
|---|---|
| **ID** | FR-PAT-11 |
| **Summary** | Patient search by phone number |
| **Priority** | Must Have |
| **Definition** | When an admin or receptionist is logged in, the system shall allow users to search for patients by phone number. Phone search shall support partial matching and return exact matches for manual check-in and quick patient lookup. The system shall normalize the phone format, query Patient records for matching phone, and display matching patients. If no match is found, the system shall display "no patient found". |

### FR-PAT-12: Patient Search by Name

| Field | Detail |
|---|---|
| **ID** | FR-PAT-12 |
| **Summary** | Patient search by name |
| **Priority** | Must Have |
| **Definition** | When an admin or receptionist is logged in, the system shall allow users to search for patients by name. Name search shall support partial matching and be case-insensitive for use when the patient phone number is not known. The system shall query Patient records for matching name (case-insensitive, partial match) and display matching patients. If no match is found, the system shall display "no patient found". |

### FR-PAT-13: Patient Record Deletion

| Field | Detail |
|---|---|
| **ID** | FR-PAT-13 |
| **Summary** | Patient record deletion |
| **Priority** | Should Have |
| **Definition** | When an admin is logged in and a patient exists, the system shall allow deletion of patient records. This is a destructive action that removes the patient, their attendance history, clinical notes, and associated user account and shall require confirmation. The system shall display a confirmation dialog with warning, delete the Patient record upon confirmation, delete the associated User record, and confirm deletion. Admin cannot delete patients with active attendance records in the current month due to data retention policy. |

### FR-PAT-14: Patient Photo Upload

| Field | Detail |
|---|---|
| **ID** | FR-PAT-14 |
| **Summary** | Patient photo upload |
| **Priority** | Could Have |
| **Definition** | When an admin or receptionist is logged in and a patient exists, the system shall allow uploading patient photos for easy identification. Photos shall be displayed on patient profiles and check-in confirmation screens. The system shall upload and store the photo, and display the photo on profile. Photos must be under 5MB and in supported formats: JPG, PNG. |

## Company and Contract Management (FR-COMP)

### FR-COMP-01: Company/Insurer Registration

| Field | Detail |
|---|---|
| **ID** | FR-COMP-01 |
| **Summary** | Company/insurer registration |
| **Priority** | Must Have |
| **Definition** | When an admin is logged in with admin role, the system shall allow registration of new companies or insurance providers. Company registration shall include company name and contact person information. Companies can have multiple contracts with different pricing. The system shall validate that required fields are present and non-empty, create a Company record, and confirm company creation. Company name must be unique, and duplicate names shall be rejected. |

### FR-COMP-02: Company List View

| Field | Detail |
|---|---|
| **ID** | FR-COMP-02 |
| **Summary** | Company list view |
| **Priority** | Must Have |
| **Definition** | When an admin or receptionist is logged in, the system shall allow viewing a list of all registered companies. The list shall display company name, contact person, and active status. Admin can manage contracts from this view. The system shall query Company records and display the company list with summary information. Users can click on a company to view details and manage contracts. |

### FR-COMP-03: Company Information Update

| Field | Detail |
|---|---|
| **ID** | FR-COMP-03 |
| **Summary** | Company information update |
| **Priority** | Must Have |
| **Definition** | When an admin is logged in and a company exists, the system shall allow updating company information including name and contact person. The system shall validate changes including non-negative limits, valid company/contract, and required fields, update the Company record, and confirm the update. Company name must remain unique, and updates that create duplicates shall be rejected. |

### FR-COMP-04: Company Contract Creation

| Field | Detail |
|---|---|
| **ID** | FR-COMP-04 |
| **Summary** | Company contract creation |
| **Priority** | Must Have |
| **Definition** | When an admin is logged in and a company exists, the system shall allow creation of pricing contracts for companies. Each contract shall define a package size (number of sessions) and price per session in Egyptian Pounds. Package sizes shall be fully customizable by admin, and a company can have multiple contracts. The system shall validate that values are positive numbers, create a Contract record linked to the company, and confirm contract creation. Package size must be at least 1 session, and price must be non-negative. |

### FR-COMP-05: Company Contract List

| Field | Detail |
|---|---|
| **ID** | FR-COMP-05 |
| **Summary** | Company contract list |
| **Priority** | Must Have |
| **Definition** | When an admin or receptionist is logged in and a company exists, the system shall allow viewing all contracts for that specific company. The list shall display package size, price per session, and active status. The system shall query Contract records for that company and display the contract list with pricing information. |

### FR-COMP-06: Contract Deactivation

| Field | Detail |
|---|---|
| **ID** | FR-COMP-06 |
| **Summary** | Contract deactivation |
| **Priority** | Must Have |
| **Definition** | When an admin is logged in and a contract exists, the system shall allow deactivation of contracts. Deactivated contracts cannot be assigned to new patients but shall remain valid for existing patients who were assigned before deactivation. The system shall update the Contract record active field to false and confirm deactivation. Existing patients with this contract shall retain their pricing (grandfathered). |

### FR-COMP-07: Patient Contract Assignment

| Field | Detail |
|---|---|
| **ID** | FR-COMP-07 |
| **Summary** | Patient contract assignment |
| **Priority** | Must Have |
| **Definition** | When an admin or receptionist is logged in and a patient, company, and contract exist, the system shall allow assignment of a company and contract to a patient during registration or profile update. The assigned contract shall determine the price per session for that patient. The system shall load that company's active contracts, update the Patient record with companyId and contractId, and confirm assignment. A patient can be self-pay (no company) by setting selfPayPrice instead. Only active contracts can be assigned, and deactivated contracts shall not be shown in the dropdown. |

### FR-COMP-08: Self-Pay Price Configuration

| Field | Detail |
|---|---|
| **ID** | FR-COMP-08 |
| **Summary** | Self-pay price configuration |
| **Priority** | Must Have |
| **Definition** | When an admin or receptionist is logged in and a patient exists, the system shall allow setting a self-pay price for patients who are not sponsored by a company. This price per session shall be used for billing self-pay patients. The system shall validate that the price is non-negative, update the Patient record selfPayPrice field, and confirm the price setting. A patient can be switched to company-sponsored by selecting company and contract. |


## Check-in System (FR-CHK)

### FR-CHK-01: QR Code Patient Check-in

| Field | Detail |
|---|---|
| **ID** | FR-CHK-01 |
| **Summary** | QR code patient check-in |
| **Priority** | Must Have |
| **Definition** | When a receptionist is logged in, a patient has a QR code, and the device has a camera, the system shall allow check-in by scanning the QR code using the device camera. Upon successful scan, the system shall validate session balance and limits, record attendance, decrement balance, and display any relevant clinical notes or doctor notes. The system shall validate that the patient exists and status=active, check that session balance > 0, check that session limits are not exceeded (day/week/month), check for unread doctor notes blocking gate, atomically decrement the session balance, create an Attendance record with method='qr', display check-in confirmation with remaining balance, and display clinical notes and doctor notes. If balance = 0, check-in shall be blocked with "Zero balance - please refill sessions" message and 400 Bad Request status. If daily/weekly/monthly limit is exceeded, a warning shall be shown with override option for admin. If unread doctor notes exist, check-in shall be blocked with "Unread doctor notes - must acknowledge before check-in" message and 403 status. If patient status is on_hold, check-in shall be blocked with "Patient on hold" message and 403 status. If patient status is discharged, check-in shall be blocked with "Patient discharged" message and 403 status. If the QR code is invalid or patient not found, the system shall display "Invalid QR code or patient not found" error with 404 Not Found status. If network is unavailable, check-in shall be queued for offline sync with "Queued for sync" message. |

### FR-CHK-02: Manual Patient Check-in by Search

| Field | Detail |
|---|---|
| **ID** | FR-CHK-02 |
| **Summary** | Manual patient check-in |
| **Priority** | Must Have |
| **Definition** | When a receptionist is logged in and a patient exists, the system shall allow manual check-in by searching for the patient by name or phone number for use when QR code is unavailable or patient forgets their QR code. Manual check-ins shall be flagged with the receptionist's user ID for audit purposes. The system shall validate that the patient exists and status=active, check that session balance > 0, check that session limits are not exceeded, check for unread doctor notes blocking gate, atomically decrement the session balance, create an Attendance record with method='manual' and checkedInBy=receptionist ID, display check-in confirmation with remaining balance, and display clinical notes and doctor notes. If balance = 0, check-in shall be blocked with "Zero balance - please refill sessions" message and 400 Bad Request status. If daily/weekly/monthly limit is exceeded, a warning shall be shown with override option for admin. If unread doctor notes exist, check-in shall be blocked with "Unread doctor notes - must acknowledge before check-in" message and 403 status. If patient status is on_hold or discharged, check-in shall be blocked with appropriate message and 403 status. If the patient is not found, the system shall display "Patient not found" error with 404 Not Found status. If network is unavailable, check-in shall be queued for offline sync with "Queued for sync" message. |

### FR-CHK-03: Session Balance Validation at Check-in

| Field | Detail |
|---|---|
| **ID** | FR-CHK-03 |
| **Summary** | Session balance validation |
| **Priority** | Must Have |
| **Definition** | When check-in is initiated for a patient, the system shall validate that the patient has sufficient session balance before allowing check-in. The system shall retrieve the patient sessionBalance, check if balance > 0, proceed with check-in if balance > 0, and block check-in if balance <= 0 with a prompt to refill sessions. Admin override can bypass zero balance block if implemented. |

### FR-CHK-04: Daily Session Limit Validation

| Field | Detail |
|---|---|
| **ID** | FR-CHK-04 |
| **Summary** | Daily session limit validation |
| **Priority** | Must Have |
| **Definition** | When a patient has maxSessionsPerDay configured and check-in is initiated, the system shall validate that the patient has not exceeded their configured daily session limit. The system shall retrieve the patient maxSessionsPerDay, count today's attendance records for this patient, compare the count to the limit, proceed with check-in if count < limit, and display a warning if count >= limit. Admin override can bypass daily limit warning. If the limit is not configured (null), no daily limit shall be enforced. |

### FR-CHK-05: Weekly Session Limit Validation

| Field | Detail |
|---|---|
| **ID** | FR-CHK-05 |
| **Summary** | Weekly session limit validation |
| **Priority** | Must Have |
| **Definition** | When a patient has maxSessionsPerWeek configured and check-in is initiated, the system shall validate that the patient has not exceeded their configured weekly session limit. Week shall start on Saturday (Egypt standard). The system shall retrieve the patient maxSessionsPerWeek, calculate week start (Saturday) in Cairo timezone, count attendance records since week start for this patient, compare the count to the limit, proceed with check-in if count < limit, and display a warning if count >= limit. Admin override can bypass weekly limit warning. If the limit is not configured (null), no weekly limit shall be enforced. |

### FR-CHK-06: Monthly Session Limit Validation

| Field | Detail |
|---|---|
| **ID** | FR-CHK-06 |
| **Summary** | Monthly session limit validation |
| **Priority** | Must Have |
| **Definition** | When a patient has maxSessionsPerMonth configured and check-in is initiated, the system shall validate that the patient has not exceeded their configured monthly session limit. Month shall start on the 1st. The system shall retrieve the patient maxSessionsPerMonth, calculate month start (1st of current month) in Cairo timezone, count attendance records since month start for this patient, compare the count to the limit, proceed with check-in if count < limit, and display a warning if count >= limit. Admin override can bypass monthly limit warning. If the limit is not configured (null), no monthly limit shall be enforced. |

### FR-CHK-07: Admin Override for Check-in Restrictions

| Field | Detail |
|---|---|
| **ID** | FR-CHK-07 |
| **Summary** | Admin check-in override |
| **Priority** | Must Have |
| **Definition** | When check-in is blocked or warned and an admin is logged in, the system shall allow the admin to override check-in warnings (session limits, on-hold status) and proceed with check-in anyway. Overrides shall be logged with the admin's user ID and reason for exceptional cases. When a check-in warning or block occurs, the system shall display an override option, allow the admin to click "Override", allow the admin to enter an override reason, proceed with check-in, record the override reason in the Attendance record, and confirm check-in with override note. Zero balance cannot be overridden (must add sessions first). |

### FR-CHK-08: Attendance Record Creation

| Field | Detail |
|---|---|
| **ID** | FR-CHK-08 |
| **Summary** | Attendance record creation |
| **Priority** | Must Have |
| **Definition** | When check-in validation passes, the system shall create an attendance record for each successful check-in. The record shall include patient ID, timestamp, check-in method (qr/manual), staff user ID, override reason (if applicable), price at check-in, and day key for efficient querying. The system shall calculate the current timestamp in Cairo timezone, generate a day key (YYYY-MM-DD), determine the price at check-in (from contract or self-pay), create an Attendance record with all fields, and save the record to the database. If attendance record creation fails, check-in shall be rolled back (balance restored). |

### FR-CHK-09: Atomic Session Balance Decrement

| Field | Detail |
|---|---|
| **ID** | FR-CHK-09 |
| **Summary** | Atomic session balance decrement |
| **Priority** | Must Have — *Rationale: Without atomicity, two simultaneous check-ins (e.g., a QR scan and a manual check-in racing on the same patient) could both read a balance of 1, both decrement it, and produce a final balance of -1. The MongoDB `$inc` with a `$gt: 0` guard collapses the read-modify-write into a single atomic operation, making this impossible.* |
| **Definition** | When check-in validation passes, the system shall atomically decrement the patient's session balance by 1 using an atomic database operation to prevent race conditions where multiple check-ins could occur simultaneously and incorrectly decrement the balance. The system shall execute an atomic update: Patient.updateOne({ _id: patientId, sessionBalance: { $gt: 0 } }, { $inc: { sessionBalance: -1 } }), check if the update succeeded (modifiedCount > 0), proceed with check-in if successful, and block check-in if failed (balance hit zero). If atomic decrement fails due to zero balance, check-in shall be blocked with zero balance error. |

### FR-CHK-10: Check-in Confirmation Display

| Field | Detail |
|---|---|
| **ID** | FR-CHK-10 |
| **Summary** | Check-in confirmation display |
| **Priority** | Must Have |
| **Definition** | When check-in completes successfully, the system shall display a confirmation screen showing patient name, remaining session balance, and any relevant notes to confirm to the receptionist that check-in was successful. The system shall retrieve the updated patient balance, retrieve active clinical notes, retrieve unread doctor notes, and display the confirmation screen with patient info, remaining balance, clinical notes, and doctor notes. |

### FR-CHK-11: Duplicate Check-in Prevention

| Field | Detail |
|---|---|
| **ID** | FR-CHK-11 |
| **Summary** | Duplicate check-in prevention |
| **Priority** | Must Have |
| **Definition** | When check-in is initiated, the system shall prevent duplicate check-ins for the same patient within a 5-second window to prevent accidental double-scanning of QR codes or double-clicking manual check-in. The system shall check for attendance records for this patient in the last 5 seconds, return "duplicate" status with existing attendance if recent attendance is found, and proceed normally with check-in if no recent attendance. |

### FR-CHK-12: Excused Absence Recording

| Field | Detail |
|---|---|
| **ID** | FR-CHK-12 |
| **Summary** | Excused absence recording |
| **Priority** | Must Have |
| **Definition** | When an admin or receptionist is logged in, a patient exists, and the patient has a weekly schedule, the system shall allow recording an excused absence for a patient on a scheduled day. Excused absences shall not count toward consecutive absence detection and shall not trigger absence alerts. The system shall create an Attendance record with method='excused' and excusedAbsence=true, and confirm the excused absence. Cannot record excused absence for future dates or dates that already have attendance. |

### FR-CHK-13: Patient Attendance History View

| Field | Detail |
|---|---|
| **ID** | FR-CHK-13 |
| **Summary** | Patient attendance history view |
| **Priority** | Must Have |
| **Definition** | When an admin or receptionist is logged in and a patient exists, the system shall allow authorized staff to view the patient's complete attendance history. The history shall show date, time, check-in method, staff member who performed check-in, and override reasons. History can be filtered by date range. The system shall query Attendance records for this patient and display the attendance history in reverse chronological order. Users can filter by date range. |

### FR-CHK-14: Offline Check-in Queuing

| Field | Detail |
|---|---|
| **ID** | FR-CHK-14 |
| **Summary** | Offline check-in queuing |
| **Priority** | Must Have |
| **Definition** | When network is unavailable during a check-in attempt, the system shall queue check-in requests locally. Queued check-ins shall be stored in browser storage and automatically synchronized when connectivity is restored to ensure check-ins are not lost during outages. When check-in is attempted and network request fails, the system shall detect offline status, queue check-in data locally (patient ID, method, timestamp), display "queued for sync" message, and when network is restored, automatically sync queued check-ins. If local storage is full, the system shall display an error and prevent check-in. |

### FR-CHK-15: Offline Check-in Queue Synchronization

| Field | Detail |
|---|---|
| **ID** | FR-CHK-15 |
| **Summary** | Offline check-in queue synchronization |
| **Priority** | Must Have |
| **Definition** | When network is restored and queued check-ins exist, the system shall automatically synchronize queued offline check-ins. Check-ins shall be sent to the server in the order they were queued. Successful sync shall remove items from queue; failed items shall remain for retry. When network connectivity is detected, the system shall process queued check-ins in order, send each queued check-in to the server, remove from queue if successful, keep in queue for retry if failed, and display sync status to user. If check-in fails server validation (e.g., balance became zero), the system shall display an error and remove from queue. |

## Clinical Notes System (FR-CLN)

### FR-CLN-01: Clinical Note Creation

| Field | Detail |
|---|---|
| **ID** | FR-CLN-01 |
| **Summary** | Clinical note creation |
| **Priority** | Must Have |
| **Definition** | When an admin or physiotherapist is logged in and a patient exists, the system shall allow adding clinical notes to the patient profile. Clinical notes are internal staff observations or instructions with severity levels: info, warning, critical. The system shall validate that the note body is not empty, create the clinical note with isActive=true and createdBy=user ID, and confirm note creation. If severity is not selected, the system shall default to "info". If the patient has no existing notes, the system shall initialize the notes array. If the note is critical, the system shall automatically create an alert for physiotherapists. The note body is a required field, and empty notes shall be rejected with 400 Bad Request status. If the patient does not exist, the system shall return 404 Not Found status. |

### FR-CLN-02: Clinical Note Display at Check-in

| Field | Detail |
|---|---|
| **ID** | FR-CLN-02 |
| **Summary** | Clinical note display at check-in |
| **Priority** | Must Have |
| **Definition** | When a patient has active clinical notes and check-in occurs, the system shall display all active clinical notes for the patient. Notes shall be displayed on the confirmation screen with severity indicators (color-coded) to ensure physiotherapists see relevant instructions before treatment. The system shall retrieve the patient's active clinical notes and display notes on the confirmation screen. Notes shall be color-coded by severity (info=blue, warning=yellow, critical=red). |

### FR-CLN-03: Clinical Note Acknowledgment per Session

| Field | Detail |
|---|---|
| **ID** | FR-CLN-03 |
| **Summary** | Clinical note acknowledgment |
| **Priority** | Must Have |
| **Definition** | When a physiotherapist is logged in, an attendance record exists, and a clinical note exists, the system shall allow the physiotherapist to acknowledge clinical notes for a specific session. Acknowledgment shall be recorded per attendance and shall not deactivate the note to track that the physiotherapist saw the note for that particular session. The system shall add the note ID to the attendance record's acknowledgedClinicalNotes array and confirm acknowledgment. |

### FR-CLN-04: Clinical Note Deactivation

| Field | Detail |
|---|---|
| **ID** | FR-CLN-04 |
| **Summary** | Clinical note deactivation |
| **Priority** | Must Have |
| **Definition** | When an admin is logged in and a clinical note exists, the system shall allow deactivating clinical notes. Deactivated notes shall no longer be displayed at check-in but shall remain in the patient history for audit purposes. Deactivation shall record who deactivated the note and when. The system shall set note isActive=false, set note deactivatedAt=current timestamp, set note deactivatedBy=user ID, and confirm deactivation. |

### FR-CLN-05: Clinical Note Severity Classification

| Field | Detail |
|---|---|
| **ID** | FR-CLN-05 |
| **Summary** | Clinical note severity classification |
| **Priority** | Must Have |
| **Definition** | When a user is creating or editing a clinical note, the system shall support three severity levels: info (general information), warning (cautionary instruction), and critical (safety-critical instruction). Severity shall determine visual presentation priority. The system shall save the severity with the note and display the note with severity-appropriate styling. Severity shall default to info if not specified. |

### FR-CLN-06: Clinical Note History View

| Field | Detail |
|---|---|
| **ID** | FR-CLN-06 |
| **Summary** | Clinical note history view |
| **Priority** | Should Have |
| **Definition** | When an admin is logged in and a patient exists, the system shall allow viewing all clinical notes for the patient, including both active and deactivated notes. History shall show note body, severity, creation date, creator, and deactivation details if applicable. The system shall display all clinical notes (active and deactivated) with deactivated notes visually distinguished. |

### FR-CLN-07: Clinical Note Templates

| Field | Detail |
|---|---|
| **ID** | FR-CLN-07 |
| **Summary** | Clinical note templates |
| **Priority** | Could Have |
| **Definition** | When an admin is logged in, the system shall provide pre-defined clinical note templates for common conditions and instructions. Templates can be customized and selected when creating clinical notes to save time. When a user creates a clinical note, the system shall allow selecting a template from dropdown, populate the note body with template, allow the user to edit template content, and save the note. Users can create notes without template. |

## Doctor Visit Notes (FR-DOC)

### FR-DOC-01: Doctor Visit Note Creation

| Field | Detail |
|---|---|
| **ID** | FR-DOC-01 |
| **Summary** | Doctor visit note creation |
| **Priority** | Must Have |
| **Definition** | When an admin or receptionist is logged in and a patient exists, the system shall allow recording doctor visit notes on behalf of patients to capture external medical instructions from the patient's referring doctor or orthopedic surgeon. Notes shall include visit date, doctor type, and instructions given. The system shall validate that visit date, doctor type, and instructions are present, validate that visit date is not in future, create doctor visit note with acknowledged=false, and confirm note creation. If visit date is today, the system shall default to today's date. If doctor type is not selected, the system shall default to "other". Visit date, doctor type, and instructions are required fields, and missing fields shall return 400 Bad Request. If visit date is in future, the system shall return 400 Bad Request with "Visit date cannot be in future" message. If the patient does not exist, the system shall return 404 Not Found status. |

### FR-DOC-02: Unread Doctor Visit Note Display at Check-in

| Field | Detail |
|---|---|
| **ID** | FR-DOC-02 |
| **Summary** | Unread doctor note display |
| **Priority** | Must Have |
| **Definition** | When a patient has unread doctor visit notes and check-in occurs, the system shall display unread doctor visit notes prominently. Unread notes shall appear as a banner or alert requiring acknowledgment before proceeding with treatment to ensure staff are aware of external medical instruction changes. If unread notes exist, the system shall block check-in, display unread notes prominently, and require staff to acknowledge notes before proceeding. If no unread notes, check-in shall proceed normally. |

### FR-DOC-03: Doctor Visit Note Acknowledgment

| Field | Detail |
|---|---|
| **ID** | FR-DOC-03 |
| **Summary** | Doctor visit note acknowledgment |
| **Priority** | Must Have |
| **Definition** | When a doctor visit note exists and is unread, and a user is logged in with appropriate role (physiotherapist or admin), the system shall allow acknowledging doctor visit notes. Acknowledgment shall mark the note as read and record who acknowledged it and when. Once acknowledged, the note shall no longer block check-in. The system shall set note acknowledged=true, set note acknowledgedBy=user ID, set note acknowledgedAt=current timestamp, allow the user to optionally add acknowledgment comment, and confirm acknowledgment. |

### FR-DOC-04: Doctor Visit Note Check-in Blocking Gate

| Field | Detail |
|---|---|
| **ID** | FR-DOC-04 |
| **Summary** | Doctor note check-in blocking gate |
| **Priority** | Must Have — *Rationale: A patient may return from an orthopaedic appointment with new instructions (e.g., "avoid TENS for 2 weeks", "increase weight-bearing exercises"). If the system allowed check-in before staff read these notes, the physiotherapist could continue a treatment plan that is now medically contraindicated. The blocking gate enforces a mandatory review point at the exact moment care resumes.* |
| **Definition** | When check-in is attempted and a patient has unread doctor visit notes, the system shall block patient check-in. This blocking gate shall ensure that physiotherapists and rehabilitation captains review external medical instructions before starting any new session, preventing continuation of outdated treatment plans. When check-in validation passes (balance, limits) and unread doctor visit notes exist, the system shall block check-in with reason="unread_doctor_notes", display unread notes for acknowledgment, and allow check-in to proceed after acknowledgment. If no unread notes, check-in shall proceed. |

### FR-DOC-05: Doctor Visit Note History View

| Field | Detail |
|---|---|
| **ID** | FR-DOC-05 |
| **Summary** | Doctor visit note history view |
| **Priority** | Must Have |
| **Definition** | When an admin or receptionist is logged in and a patient exists, the system shall allow authorized staff to view all doctor visit notes for the patient, including both acknowledged and unacknowledged notes. History shall show visit date, doctor type, instructions, acknowledgment status, and acknowledgment details. The system shall display all doctor visit notes with acknowledgment status, with unacknowledged notes visually distinguished. |

## Treatment Program Management (FR-TREAT)

### FR-TREAT-01: Treatment Program Creation and Management

| Field | Detail |
|---|---|
| **ID** | FR-TREAT-01 |
| **Summary** | Treatment program creation and management |
| **Priority** | Must Have |
| **Definition** | When an admin is logged in and a patient exists, the system shall allow creating, updating, activating, and deactivating treatment programs. Programs shall contain therapy modalities (MAGN, TENS, LASER, IR, MASSAGE, US) with durations in minutes. At least one modality is required. The system shall validate modality types, save the program with isActive status, and confirm creation or update. At least one modality is required, duration must be 1-120 minutes, and invalid modality types shall be rejected. |

### FR-TREAT-02: Treatment Program View

| Field | Detail |
|---|---|
| **ID** | FR-TREAT-02 |
| **Summary** | Treatment program view |
| **Priority** | Must Have |
| **Definition** | When a user is logged in and a patient has a treatment program, the system shall display treatment programs for patients. The view shall show all modalities, types, durations, and active status. Patients shall have read-only access. The system shall display the treatment program with all modalities. If no program exists, the system shall display "No treatment program" message. |

### FR-TREAT-03: Treatment Program Deletion and History

| Field | Detail |
|---|---|
| **ID** | FR-TREAT-03 |
| **Summary** | Treatment program deletion and history |
| **Priority** | Should Have |
| **Definition** | When an admin is logged in and a treatment program exists, the system shall allow deleting treatment programs (permanent, requires confirmation) and maintain change history showing previous versions, modification dates, and who made changes. The system shall request confirmation, delete the program upon confirmation, and maintain change history. Deletion is not allowed if the program is currently active. |

## Alert System (FR-ALERT)

### FR-ALERT-01: Alert Creation for Absence

| Field | Detail |
|---|---|
| **ID** | FR-ALERT-01 |
| **Summary** | Absence alert creation |
| **Priority** | Must Have |
| **Definition** | When a patient has missed consecutive sessions, the system shall automatically create alerts. Absence alerts shall be created by the daily absence detection job and include patient info, absence count, and missed dates. When the daily absence detection job runs and consecutive absence is detected, the system shall create an absence alert with type="absence" and mark the alert as active. |

### FR-ALERT-02: Alert Creation for Low Balance

| Field | Detail |
|---|---|
| **ID** | FR-ALERT-02 |
| **Summary** | Low balance alert creation |
| **Priority** | Must Have |
| **Definition** | When a patient session balance falls below a threshold (default: 3 sessions), the system shall automatically create alerts. Low balance alerts shall warn that patient will soon need to purchase more sessions. When patient session balance is decremented and balance < threshold, the system shall create a low balance alert and mark the alert as active. |

### FR-ALERT-03: Alert Creation for Zero Balance

| Field | Detail |
|---|---|
| **ID** | FR-ALERT-03 |
| **Summary** | Zero balance alert creation |
| **Priority** | Must Have |
| **Definition** | When a patient session balance reaches zero, the system shall automatically create alerts. Zero balance alerts shall indicate patient cannot check in until more sessions are purchased. When patient session balance is decremented and balance == 0, the system shall create a zero balance alert and mark the alert as active. |

### FR-ALERT-04: Alert Creation for Clinical Notes

| Field | Detail |
|---|---|
| **ID** | FR-ALERT-04 |
| **Summary** | Clinical note alert creation |
| **Priority** | Must Have |
| **Definition** | When a critical clinical note is added to a patient profile, the system shall automatically create alerts. Clinical alerts shall ensure physiotherapists are aware of important patient information. When a user creates a clinical note with severity=critical, the system shall create a clinical alert, mark the alert as active, and push the alert to physio dashboards. |

### FR-ALERT-05: Alert Display on Dashboard

| Field | Detail |
|---|---|
| **ID** | FR-ALERT-05 |
| **Summary** | Alert dashboard display |
| **Priority** | Must Have |
| **Definition** | When active alerts exist and a user opens a dashboard, the system shall display active alerts on admin and physiotherapist dashboards. Alerts shall be sorted by priority and include patient info, alert type, and timestamp. The system shall retrieve active alerts, display alerts in the alert section, and sort alerts by priority (critical > warning > info). |

### FR-ALERT-06: Alert Acknowledgment

| Field | Detail |
|---|---|
| **ID** | FR-ALERT-06 |
| **Summary** | Alert acknowledgment |
| **Priority** | Must Have |
| **Definition** | When an alert exists and is active, and an admin or physiotherapist is logged in, the system shall allow users to acknowledge alerts. Acknowledgment shall mark the alert as acknowledged and record who acknowledged it and when. Acknowledged alerts shall remain visible but be visually distinguished. The system shall set alert acknowledged=true, set alert acknowledgedBy=user ID, set alert acknowledgedAt=timestamp, and visually distinguish acknowledged alerts. |

### FR-ALERT-07: Alert Resolution

| Field | Detail |
|---|---|
| **ID** | FR-ALERT-07 |
| **Summary** | Alert resolution |
| **Priority** | Must Have |
| **Definition** | When an alert exists and is active, and an admin or physiotherapist is logged in, the system shall allow users to resolve alerts when the underlying issue is fixed. Resolution shall mark the alert as resolved and remove it from active display. The system shall set alert status="resolved", set alert resolvedAt=timestamp, set alert resolvedBy=user ID, and remove the alert from active display. |

### FR-ALERT-08: Alert Auto-Archive

| Field | Detail |
|---|---|
| **ID** | FR-ALERT-08 |
| **Summary** | Alert auto-archive |
| **Priority** | Could Have |
| **Definition** | When an alert is resolved and the archive period has elapsed (default: 30 days), the system shall automatically archive resolved alerts. Archived alerts shall not be displayed in active views but shall remain in the database for reporting. When a scheduled job runs daily, the system shall find resolved alerts older than the archive period, set alert status="archived", and remove the alert from active display. |

### FR-ALERT-09: Alert Priority Classification

| Field | Detail |
|---|---|
| **ID** | FR-ALERT-09 |
| **Summary** | Alert priority classification |
| **Priority** | Must Have |
| **Definition** | When an alert is created, the system shall classify alerts by priority: critical (zero balance, critical clinical notes), warning (low balance, absence), and info (general notifications). Priority shall determine display order and visual emphasis. The system shall determine priority based on alert type, set the alert priority field, and display the alert according to priority. |

### FR-ALERT-10: Alert Notification Push

| Field | Detail |
|---|---|
| **ID** | FR-ALERT-10 |
| **Summary** | Alert notification push |
| **Priority** | Must Have |
| **Definition** | When a new alert is created, the system shall push new alerts to admin and physiotherapist dashboards in real-time using Socket.IO so users see new alerts immediately without page refresh. The system shall emit a Socket.IO event to the admin room, emit a Socket.IO event to the physio room, and have connected dashboards receive and display the alert. If a user is not connected, the alert shall be displayed on the next page load. |

## Absence Detection System (FR-ABSENCE)

### FR-ABSENCE-01: Daily Absence Detection Job

| Field | Detail |
|---|---|
| **ID** | FR-ABSENCE-01 |
| **Summary** | Daily absence detection job |
| **Priority** | Must Have |
| **Definition** | When the system is running and node-cron is configured, the system shall run a daily job to detect patient absences. The job shall run at 9:00 PM Cairo time (after operating hours) to check which patients did not check in today. When the cron job triggers at 9:00 PM Cairo time, the system shall retrieve all active patients, check attendance records for today, identify patients with no check-in today, and process absences. If the job fails, the system shall log the error and retry the next day. |

### FR-ABSENCE-02: Consecutive Absence Counting

| Field | Detail |
|---|---|
| **ID** | FR-ABSENCE-02 |
| **Summary** | Consecutive absence counting |
| **Priority** | Must Have |
| **Definition** | When the daily absence detection job is running, the system shall count consecutive absences for each patient. Consecutive absences are missed days in a row without excused absences, and the count shall reset after a check-in or excused absence. When the system identifies an absent patient, it shall check yesterday's attendance, increment the consecutive count if yesterday was also absent, and reset the count to 1 if yesterday was present or excused. |

### FR-ABSENCE-03: Absence Alert Trigger

| Field | Detail |
|---|---|
| **ID** | FR-ABSENCE-03 |
| **Summary** | Absence alert trigger |
| **Priority** | Must Have |
| **Definition** | When the consecutive absence count reaches threshold (default: 2), the system shall trigger absence alerts. The alert shall include patient info, absence count, and dates missed. When the system detects consecutive absence count >= threshold, it shall create an absence alert, push the alert to dashboards, and send SMS notification. |

### FR-ABSENCE-04: SMS Notification for Absence

| Field | Detail |
|---|---|
| **ID** | FR-ABSENCE-04 |
| **Summary** | Absence SMS notification |
| **Priority** | Must Have |
| **Definition** | When consecutive absence count reaches threshold and a patient has a valid phone, the system shall send SMS notifications to patients to inform them of absence count and encourage return. When an absence alert is triggered, the system shall format the SMS message in Arabic, send the SMS via Twilio to the patient phone, and log the SMS delivery status. If SMS fails, the system shall log the error and the alert shall still appear on the dashboard. |

### FR-ABSENCE-05: Absence Detection Timezone Configuration

| Field | Detail |
|---|---|
| **ID** | FR-ABSENCE-05 |
| **Summary** | Absence detection timezone configuration |
| **Priority** | Must Have |
| **Definition** | When the system is configured, it shall use Africa/Cairo timezone for absence detection. All date calculations shall consider Cairo time to ensure accurate absence detection for the operating day. When the cron job runs, the system shall use Africa/Cairo timezone for date calculations, determine "today" in Cairo time, and check attendance for Cairo today. |

### FR-ABSENCE-06: Excused Absence Exclusion

| Field | Detail |
|---|---|
| **ID** | FR-ABSENCE-06 |
| **Summary** | Excused absence exclusion |
| **Priority** | Must Have |
| **Definition** | When an excused absence is recorded, the system shall exclude excused absences from consecutive absence counting. Excused absences are marked by staff and shall not trigger absence alerts. When the system checks patient attendance and attendance is marked excused, it shall skip absence counting and not increment the consecutive absence count. |

### FR-ABSENCE-07: Absence History View

| Field | Detail |
|---|---|
| **ID** | FR-ABSENCE-07 |
| **Summary** | Absence history view |
| **Priority** | Must Have |
| **Definition** | When an admin is logged in and a patient exists, the system shall allow viewing absence history for patients. History shall show dates absent, consecutive counts, and whether SMS was sent. When a user opens the patient profile and navigates to the attendance section, the system shall display absence history with dates and counts. |

### FR-ABSENCE-08: Absence Report Generation

| Field | Detail |
|---|---|
| **ID** | FR-ABSENCE-08 |
| **Summary** | Absence report generation |
| **Priority** | Could Have |
| **Definition** | When an admin is logged in, the system shall allow generating absence reports for a date range. The report shall show all patients with absences, consecutive counts, and SMS notification status. When an admin navigates to the reports section, selects absence report, and enters a date range, the system shall generate and display or export the report. |

## Dashboard System (FR-DASH)

### FR-DASH-01: Admin Dashboard Overview

| Field | Detail |
|---|---|
| **ID** | FR-DASH-01 |
| **Summary** | Admin dashboard overview |
| **Priority** | Must Have |
| **Definition** | When an admin or receptionist is logged in, the system shall provide an admin dashboard with overview statistics and quick actions. The dashboard shall show patient counts, today's check-ins, active alerts, and quick access to common tasks. When a user logs in, the system shall route to the admin dashboard, display overview statistics, and display quick action buttons. If the user is a receptionist, some admin-only actions (staff management, company contracts) shall be hidden or disabled. If data loading fails, the system shall display an error message and retry option. If the user is not admin or receptionist, the system shall redirect to the appropriate dashboard with 403 Forbidden status. |

### FR-DASH-02: Patient Statistics Display

| Field | Detail |
|---|---|
| **ID** | FR-DASH-02 |
| **Summary** | Patient statistics display |
| **Priority** | Must Have |
| **Definition** | When a user is on the admin dashboard, the system shall display patient statistics including total patients, active patients, inactive patients, and patients with low/zero balance. When the dashboard loads, the system shall query the patient collection, calculate statistics, and display statistics cards. |

### FR-DASH-03: Today's Check-ins Display

| Field | Detail |
|---|---|
| **ID** | FR-DASH-03 |
| **Summary** | Today's check-ins display |
| **Priority** | Must Have |
| **Definition** | When a user is on the admin dashboard, the system shall display today's check-ins. The list shall show patient names, check-in times, checking staff, and session method (QR/manual). When the dashboard loads, the system shall query attendance for today and display the check-in list sorted by time. |

### FR-DASH-04: Active Alerts Display

| Field | Detail |
|---|---|
| **ID** | FR-DASH-04 |
| **Summary** | Active alerts display |
| **Priority** | Must Have |
| **Definition** | When a user is on a dashboard and active alerts exist, the system shall display active alerts on dashboards. Alerts shall be sorted by priority and show patient info, alert type, and timestamp. Critical alerts shall be visually emphasized. When the dashboard loads, the system shall retrieve active alerts, display alerts sorted by priority, and highlight critical alerts. |

### FR-DASH-05: Quick Patient Search

| Field | Detail |
|---|---|
| **ID** | FR-DASH-05 |
| **Summary** | Quick patient search |
| **Priority** | Must Have |
| **Definition** | When a user is on the admin dashboard, the system shall provide quick patient search allowing finding patients by phone number or name without navigating to the patient list. When a user enters a search term, the system shall query the patient collection, display matching patients, and allow the user to click to view the patient profile. |

### FR-DASH-06: Quick Check-in Access

| Field | Detail |
|---|---|
| **ID** | FR-DASH-06 |
| **Summary** | Quick check-in access |
| **Priority** | Must Have |
| **Definition** | When a user is on the admin dashboard, the system shall provide quick access to check-in functionality. A quick check-in button shall open the check-in modal directly. When a user clicks "Quick Check-in" button, the system shall open the check-in modal allowing the user to perform check-in without navigating. |

### FR-DASH-07: Physiotherapist Dashboard Overview

| Field | Detail |
|---|---|
| **ID** | FR-DASH-07 |
| **Summary** | Physiotherapist dashboard overview |
| **Priority** | Must Have |
| **Definition** | When a user is logged in as physiotherapist, the system shall provide a physiotherapist dashboard focused on treatment workflow. The dashboard shall show today's patients, active alerts, and quick access to clinical notes. When a user logs in, the system shall route to the physio dashboard, display today's patients, and display active alerts. |

### FR-DASH-08: Today's Patients List

| Field | Detail |
|---|---|
| **ID** | FR-DASH-08 |
| **Summary** | Today's patients list |
| **Priority** | Must Have |
| **Definition** | When a user is on the physiotherapist dashboard, the system shall display today's checked-in patients. The list shall show patient names, check-in times, and treatment program info. When the dashboard loads, the system shall query today's check-ins and display the patient list with treatment info. |

### FR-DASH-09: Patient Session Details View

| Field | Detail |
|---|---|
| **ID** | FR-DASH-09 |
| **Summary** | Patient session details view |
| **Priority** | Must Have |
| **Definition** | When a user is on the physiotherapist dashboard and a patient is checked in, the system shall allow physiotherapists to view detailed session information for patients from the dashboard. Details shall include session balance, treatment program, clinical notes, and doctor visit notes. When a physiotherapist clicks on a patient, the system shall open the patient session modal and display session details, treatment program, and notes. |

### FR-DASH-10: Clinical Notes Quick Access

| Field | Detail |
|---|---|
| **ID** | FR-DASH-10 |
| **Summary** | Clinical notes quick access |
| **Priority** | Must Have |
| **Definition** | When a user is on the physiotherapist dashboard, the system shall provide quick access to clinical notes allowing physiotherapists to view and acknowledge clinical notes without navigating to the patient profile. When a physiotherapist clicks on a patient, the system shall open the patient session modal, display clinical notes, and allow the physiotherapist to acknowledge notes. |

### FR-DASH-11: Dashboard Real-time Updates

| Field | Detail |
|---|---|
| **ID** | FR-DASH-11 |
| **Summary** | Dashboard real-time updates |
| **Priority** | Must Have |
| **Definition** | When a user is on a dashboard and Socket.IO is connected, the system shall update dashboards in real-time when events occur. New check-ins, new alerts, and patient updates shall be pushed to connected dashboards without page refresh. When an event occurs (check-in, alert, patient update), the system shall emit a Socket.IO event, connected dashboards shall receive the event, and the dashboard shall update the UI automatically. If not connected, the update shall occur on the next page load. |

### FR-DASH-12: Dashboard Language Switching

| Field | Detail |
|---|---|
| **ID** | FR-DASH-12 |
| **Summary** | Dashboard language switching |
| **Priority** | Must Have |
| **Definition** | When a user is on a dashboard, the system shall allow language switching between Arabic and English. Users can toggle between languages, and the dashboard UI shall update immediately to the selected language. When a user clicks the language toggle, the system shall update the language state, re-render the dashboard in the new language, and adjust the layout for RTL/LTR. |

### FR-DASH-13: Dashboard Customization

| Field | Detail |
|---|---|
| **ID** | FR-DASH-13 |
| **Summary** | Dashboard customization |
| **Priority** | Could Have |
| **Definition** | When a user is logged in, the system shall allow users to customize their dashboard layout by rearranging widgets and choosing which statistics to display. Customization preferences shall be saved per user. When a user clicks "Customize Dashboard", drags widgets to rearrange, toggles visibility of statistics, and saves preferences, the dashboard layout shall be customized per user preferences. |

## Patient Portal (FR-PORTAL)

### FR-PORTAL-01: Patient Portal Login

| Field | Detail |
|---|---|
| **ID** | FR-PORTAL-01 |
| **Summary** | Patient portal login |
| **Priority** | Must Have |
| **Definition** | When a patient user account exists, the system shall allow patients to log in to the patient portal using their phone number and password. Login shall use the same authentication system as staff roles. When a patient navigates to the portal login, enters phone and password, the system shall validate credentials, issue a JWT token, and route to the patient dashboard. Invalid credentials shall show an error. Account lockout shall apply after 5 failed attempts. |

### FR-PORTAL-02: Patient Profile View

| Field | Detail |
|---|---|
| **ID** | FR-PORTAL-02 |
| **Summary** | Patient profile view |
| **Priority** | Must Have |
| **Definition** | When a patient is logged in to the portal, the system shall allow patients to view their profile information. The view shall show name, phone number, age, company/contract info, and status. The profile shall be read-only for patients. When a patient navigates to the profile section, the system shall retrieve patient data and display profile information. |

### FR-PORTAL-03: Session Balance Display

| Field | Detail |
|---|---|
| **ID** | FR-PORTAL-03 |
| **Summary** | Session balance display |
| **Priority** | Must Have |
| **Definition** | When a patient is logged in to the portal, the system shall display the patient session balance. The balance shall show remaining sessions and warn when low or zero. When a patient navigates to the dashboard, the system shall retrieve the session balance, display remaining sessions, and show a warning if low/zero. |

### FR-PORTAL-04: Treatment Program View

| Field | Detail |
|---|---|
| **ID** | FR-PORTAL-04 |
| **Summary** | Treatment program view |
| **Priority** | Must Have |
| **Definition** | When a patient is logged in to the portal and a treatment program exists, the system shall allow patients to view their treatment program. The view shall show all modalities, types, and durations. The treatment program shall be read-only for patients. When a patient navigates to the treatment section, the system shall retrieve the treatment program and display modalities and durations. If no program exists, the system shall display a message. |

### FR-PORTAL-05: Attendance History View

| Field | Detail |
|---|---|
| **ID** | FR-PORTAL-05 |
| **Summary** | Attendance history view |
| **Priority** | Must Have |
| **Definition** | When a patient is logged in to the portal, the system shall allow patients to view their attendance history. History shall show check-in dates, times, and session counts. When a patient navigates to the attendance section, the system shall retrieve attendance records and display history sorted by date. |

### FR-PORTAL-06: Clinical Notes Read-Only View

| Field | Detail |
|---|---|
| **ID** | FR-PORTAL-06 |
| **Summary** | Clinical notes read-only view |
| **Priority** | Must Have |
| **Definition** | When a patient is logged in to the portal and clinical notes exist, the system shall allow patients to view their clinical notes in read-only mode. Patients can see notes but cannot modify or acknowledge them. When a patient navigates to the clinical notes section, the system shall retrieve clinical notes and display notes in read-only format. |

### FR-PORTAL-07: Portal Password Change

| Field | Detail |
|---|---|
| **ID** | FR-PORTAL-07 |
| **Summary** | Portal password change |
| **Priority** | Must Have |
| **Definition** | When a patient is logged in to the portal, the system shall allow patients to change their password through the portal. Patients must provide current password and new password (min 8 characters). When a patient navigates to settings, enters current password, enters new password, the system shall validate the current password and update the password. Invalid current password shall show an error. New password must be at least 8 characters. |

### FR-PORTAL-08: Portal Language Switching

| Field | Detail |
|---|---|
| **ID** | FR-PORTAL-08 |
| **Summary** | Portal language switching |
| **Priority** | Must Have |
| **Definition** | When a patient is logged in to the portal, the system shall allow language switching between Arabic and English. Patients can toggle between languages, and the portal UI shall update immediately. When a patient clicks the language toggle, the system shall update the language state, re-render the portal in the new language, and adjust the layout for RTL/LTR. |

### FR-PORTAL-09: Portal Mobile Responsiveness

| Field | Detail |
|---|---|
| **ID** | FR-PORTAL-09 |
| **Summary** | Portal mobile responsiveness |
| **Priority** | Must Have |
| **Definition** | When the portal is accessed on a mobile device, the patient portal shall be fully responsive for mobile devices. Layout shall adapt to phone screens with touch-friendly controls and readable text. When the portal loads on mobile, the system shall detect screen size, apply mobile layout, and optimize UI for touch. |

### FR-PORTAL-10: Portal Read-Only Restriction

| Field | Detail |
|---|---|
| **ID** | FR-PORTAL-10 |
| **Summary** | Portal read-only restriction |
| **Priority** | Must Have |
| **Definition** | When a patient is logged in to the portal, the patient portal shall be read-only for all data except password. Patients cannot modify profile, treatment program, balance, or any other data. When a patient attempts to modify data, the system shall check authorization, block the modification, and display a read-only message. Password change is allowed. |

## Audit Logging System (FR-AUDIT)

### FR-AUDIT-01: Comprehensive Audit Log Creation

| Field | Detail |
|---|---|
| **ID** | FR-AUDIT-01 |
| **Summary** | Comprehensive audit log creation |
| **Priority** | Must Have |
| **Definition** | When a critical operation occurs, the system shall create audit logs for all critical operations: check-ins, admin overrides, balance adjustments, clinical notes, and doctor visit notes. Each log shall include user ID, patient ID, operation type, timestamp, and relevant details. When an operation completes, the system shall create an audit log record, record all operation details, and save the audit log. |

### FR-AUDIT-02: Audit Log View and Filtering

| Field | Detail |
|---|---|
| **ID** | FR-AUDIT-02 |
| **Summary** | Audit log view and filtering |
| **Priority** | Must Have |
| **Definition** | When an admin is logged in, the system shall allow viewing audit logs with filtering capabilities. Admin can filter by operation type, user, patient, and date range. When an admin navigates to the audit section, applies filters, the system shall retrieve matching audit logs and display audit logs. |

### FR-AUDIT-03: Audit Log Export and Retention

| Field | Detail |
|---|---|
| **ID** | FR-AUDIT-03 |
| **Summary** | Audit log export and retention |
| **Priority** | Should Have |
| **Definition** | When an admin is logged in and audit logs exist, the system shall allow exporting audit logs to CSV format. Audit logs shall be retained for a configurable period (default: 1 year). Logs older than retention period shall be automatically archived or deleted. When an admin applies filters and clicks "Export CSV", the system shall generate and download a CSV file. A scheduled job shall weekly archive/delete old logs per retention policy. |

## Offline Queue System (FR-OFFLINE)

### FR-OFFLINE-01: Offline Check-in Queue Creation and Storage

| Field | Detail |
|---|---|
| **ID** | FR-OFFLINE-01 |
| **Summary** | Offline check-in queue creation and storage |
| **Priority** | Must Have |
| **Definition** | When check-in is attempted without internet connectivity, the system shall create offline check-in queue entries. The queue shall store check-in data in browser localStorage and persist across page reloads until synchronization. When check-in is attempted and no connectivity is detected, the system shall create a queue entry with check-in data, store it in localStorage, and confirm the offline queue. If localStorage quota is full, the system shall display an error. |

### FR-OFFLINE-02: Offline Queue Validation and Synchronization

| Field | Detail |
|---|---|
| **ID** | FR-OFFLINE-02 |
| **Summary** | Offline queue validation and synchronization |
| **Priority** | Must Have |
| **Definition** | When internet connection is restored and queue has entries, the system shall validate and synchronize offline check-in queue entries. Validation shall check patient ID, timestamp, and data integrity. Entries shall be sent to server in order. Failed entries shall remain with error messages. When connection is restored, the system shall retrieve queue entries, validate each entry, send valid entries to server in order, have the server process check-ins, and remove synchronized entries. Invalid entries shall not be synchronized, and server validation failures shall retain the entry with error. |

### FR-OFFLINE-03: Offline Queue Status Display and Manual Retry

| Field | Detail |
|---|---|
| **ID** | FR-OFFLINE-03 |
| **Summary** | Offline queue status display and manual retry |
| **Priority** | Must Have |
| **Definition** | When queue has entries or synchronization is in progress, the system shall display offline check-in queue status showing queued count, synchronization progress, and errors. Admin/receptionist can manually retry failed entries. When a user views the check-in section, the system shall display queue status (count, progress, errors). When a user clicks "Retry" on failed entries, the system shall attempt synchronization again. |

## Real-time Updates System (FR-REAL)

### FR-REAL-01: Socket.IO Connection and Room Management

| Field | Detail |
|---|---|
| **ID** | FR-REAL-01 |
| **Summary** | Socket.IO connection and room management |
| **Priority** | Must Have |
| **Definition** | When a user accesses a dashboard, the system shall establish Socket.IO connections and manage rooms by user role. Admin/receptionist shall join admin room, physiotherapists shall join physio room. Automatic reconnection with exponential backoff shall occur if connection drops. When the dashboard loads, the client shall initiate a Socket.IO connection, the server shall identify the user role from JWT, the server shall join the user to the appropriate room, and the connection shall be established. If connection fails, the system shall retry automatically; if reconnection fails after max attempts, the system shall stop trying. |

### FR-REAL-02: Real-time Event Push

| Field | Detail |
|---|---|
| **ID** | FR-REAL-02 |
| **Summary** | Real-time event push |
| **Priority** | Must Have |
| **Definition** | When an event occurs and Socket.IO connections exist, the system shall push real-time events to connected dashboards via Socket.IO. Events shall include new alerts, check-ins, and patient data updates. Dashboard UI shall update automatically without page refresh. When an event occurs (alert, check-in, patient update), the server shall emit the appropriate event to the relevant room, connected dashboards shall receive the event, and the client shall update the relevant UI component. If not connected, the update shall appear on the next page load. |

## Bilingual Support System (FR-I18N)

### FR-I18N-01: Bilingual Language Support

| Field | Detail |
|---|---|
| **ID** | FR-I18N-01 |
| **Summary** | Bilingual language support |
| **Priority** | Must Have |
| **Definition** | When the system is configured, it shall support Arabic and English languages with complete translation coverage. All UI elements, labels, messages, and content shall be translatable. Translation files shall use JSON format. The system shall load the translation file based on selected language, parse the JSON, and make translations available to the UI. If a translation file is missing, the system shall fall back to the default language. |

### FR-I18N-02: Language Switching and RTL/LTR Layout

| Field | Detail |
|---|---|
| **ID** | FR-I18N-02 |
| **Summary** | Language switching and RTL/LTR layout |
| **Priority** | Must Have |
| **Definition** | When a user is logged in, the system shall allow switching between Arabic and English via language toggle. Layout shall automatically adjust: RTL for Arabic, LTR for English. Default language shall be Arabic for Egypt deployment. When a user clicks the language toggle, the system shall change the language state, apply RTL/LTR CSS, update the UI to the new language with correct layout. |

### FR-I18N-03: Data Localization

| Field | Detail |
|---|---|
| **ID** | FR-I18N-03 |
| **Summary** | Data localization |
| **Priority** | Must Have |
| **Definition** | When data is displayed, the system shall localize date/time, numbers, and currency display according to selected language. Arabic shall use Arabic numerals and format; English shall use Western format. Egyptian Pound (EGP) shall display with localized formatting. When the system renders data, it shall apply locale formatting based on language and display data in the language-appropriate format. |

## Security Features (FR-SEC)

### FR-SEC-01: Rate Limiting and DDoS Protection

| Field | Detail |
|---|---|
| **ID** | FR-SEC-01 |
| **Summary** | Rate limiting and DDoS protection |
| **Priority** | Must Have |
| **Definition** | When an API request is made, the system shall enforce rate limiting per IP address (100 requests/15min) and per authenticated user (200 requests/15min) to prevent brute force attacks and API abuse. Admin users can bypass rate limits for emergencies. When a request is received, the system shall check if the user is admin, skip rate limit if admin, check IP and user request counts if not admin, proceed if under limit, and reject with 429 if over limit. Rate limited requests shall receive 429 status. |

### FR-SEC-02: Input Validation and Injection Prevention

| Field | Detail |
|---|---|
| **ID** | FR-SEC-02 |
| **Summary** | Input validation and injection prevention |
| **Priority** | Must Have |
| **Definition** | When user input is received or displayed, the system shall validate and sanitize all user inputs to prevent NoSQL injection, XSS, and other injection attacks. MongoDB operators shall be stripped, HTML/JS characters shall be escaped, and data types/lengths shall be validated. When input is received, the system shall validate data type and format, strip dangerous characters ($, ., HTML, JS), process if valid, and reject if invalid. Invalid inputs shall be rejected with an error message. |

### FR-SEC-03: CSRF Protection and Security Headers

| Field | Detail |
|---|---|
| **ID** | FR-SEC-03 |
| **Summary** | CSRF protection and security headers |
| **Priority** | Must Have |
| **Definition** | When the system is configured and a state-changing request is made, the system shall protect against CSRF attacks using same-site cookies and CSRF tokens. Security headers (CSP, X-Frame-Options, HSTS, X-Content-Type-Options) shall be configured via Helmet.js. CORS shall be restricted to authorized origins. The system shall load security configuration, validate CSRF tokens for state-changing requests, apply security headers to all responses, and validate CORS origin. Invalid CSRF tokens shall result in 403, and unauthorized origins shall receive 403. |

---

# Non-Functional Requirements

## Performance Requirements (NFR-PERF)

### NFR-PERF-01: QR Check-in Response Time

| Field | Detail |
|---|---|
| **ID** | NFR-PERF-01 |
| **Summary** | QR check-in response time |
| **Priority** | Must Have |
| **Definition** | The system shall complete the QR code check-in process within 1.5 seconds under normal load (≤50 concurrent users). This includes QR scanning, patient lookup, balance validation, attendance recording, and confirmation display. Under high load (>50 concurrent users), the system shall complete the same process within 3 seconds and shall display a "Processing…" indicator for any operation exceeding 3 seconds. Any operation that does not complete within 10 seconds shall terminate with a timeout error message. |

### NFR-PERF-02: Dashboard Page Load Time

| Field | Detail |
|---|---|
| **ID** | NFR-PERF-02 |
| **Summary** | Dashboard page load time |
| **Priority** | Must Have |
| **Definition** | The system shall load dashboard pages within 2 seconds under normal load. This includes initial data fetch for statistics, alerts, and patient lists. On first load after login, additional Socket.IO connection may add 0.5s. If database query exceeds 1s, the system shall display a loading spinner; if exceeds 5s, the system shall display an error message. |

### NFR-PERF-03: Absence Alert Detection Delay

| Field | Detail |
|---|---|
| **ID** | NFR-PERF-03 |
| **Summary** | Absence alert detection delay |
| **Priority** | Must Have |
| **Definition** | The daily absence detection job shall complete processing of all active patients within 5 minutes. Alert creation and SMS notification shall complete within 2 minutes of job completion. If the patient count exceeds 200, the job may take up to 10 minutes. If the Twilio API is slow, SMS may be delayed up to 5 additional minutes. |

### NFR-PERF-04: Concurrent User Support

| Field | Detail |
|---|---|
| **ID** | NFR-PERF-04 |
| **Summary** | Concurrent user support |
| **Priority** | Must Have |
| **Definition** | The system shall support up to 50 concurrent users without significant degradation in performance. Response times shall remain within acceptable thresholds (check-in ≤ 3s, dashboard ≤ 3s). Under extreme load (>100 concurrent), the system may degrade gracefully with queueing. If concurrent users exceed 100, the system may return 503 Service Unavailable. |

## Security Requirements (NFR-SEC)

### NFR-SEC-01: Password Storage Security

| Field | Detail |
|---|---|
| **ID** | NFR-SEC-01 |
| **Summary** | Password storage security |
| **Priority** | Must Have |
| **Definition** | When a user password is being created or updated, the system shall store user passwords using bcrypt hashing with 10 rounds. Plain text passwords shall never be stored in database or logs. The system shall validate that the password length is ≥ 8 characters, hash the password using bcrypt with 10 rounds, store only the hash in database, and discard the original password from memory. If bcrypt hashing fails, the system shall return 500 error and the password shall not be stored. |

### NFR-SEC-02: JWT Token Expiry and Rotation

| Field | Detail |
|---|---|
| **ID** | NFR-SEC-02 |
| **Summary** | JWT token expiry and rotation |
| **Priority** | Must Have |
| **Definition** | When a user successfully authenticates, the system shall issue JWT access tokens with 8-hour expiry and refresh tokens with 7-day expiry. Refresh tokens must be rotated on every use to prevent replay attacks. The system shall generate an access token (8h expiry), generate a refresh token (7d expiry), store the refresh token hash in database, return both tokens to client, and on refresh, invalidate the old refresh token and issue a new one. If the refresh token is reused (already used), the system shall reject it and force re-authentication. If token generation fails, the system shall return 500 error and login shall fail. |

### NFR-SEC-03: HTTPS/TLS 1.2+ for Data in Transit

| Field | Detail |
|---|---|
| **ID** | NFR-SEC-03 |
| **Summary** | HTTPS/TLS 1.2+ for data in transit |
| **Priority** | Must Have |
| **Definition** | When the system is deployed on Vercel (frontend) and Railway (backend), the system shall enforce HTTPS/TLS 1.2+ for all API communications. HTTP requests shall be redirected to HTTPS. Sensitive data (passwords, tokens) shall never be transmitted over unencrypted connections. When a client makes an HTTP request, the server shall redirect to HTTPS (301), complete TLS 1.2+ handshake, establish encrypted communication, and transmit all data securely. If TLS handshake fails, the system shall return 502 Bad Gateway error. |

### NFR-SEC-04: MongoDB Atlas Encryption at Rest

| Field | Detail |
|---|---|
| **ID** | NFR-SEC-04 |
| **Summary** | MongoDB Atlas encryption at rest |
| **Priority** | Must Have |
| **Definition** | When the MongoDB Atlas cluster is configured, the system shall use MongoDB Atlas with encryption at rest enabled. All database data shall be encrypted using AWS KMS-managed encryption keys. When data is written to MongoDB, Atlas shall encrypt data at rest using AES-256, encryption keys shall be managed by AWS KMS, and data shall be stored encrypted on disk. If the encryption service fails, Atlas shall return an error and the write shall fail. |

### NFR-SEC-05: Server-Side Role-Based Authorization

| Field | Detail |
|---|---|
| **ID** | NFR-SEC-05 |
| **Summary** | Server-side role-based authorization |
| **Priority** | Must Have |
| **Definition** | When an API request is received with a JWT token, the system shall enforce role-based access control (RBAC) on all API endpoints. Authorization checks must occur on the server side; client-side checks alone are insufficient. The system shall verify the JWT token, extract the role from token, have middleware check if the role has permission for the endpoint, proceed with the request if authorized, and return 403 Forbidden if unauthorized. If the token is missing or invalid, 401 Unauthorized shall be returned. If the role is unrecognized, 403 Forbidden shall be returned. |

### NFR-SEC-06: Audit Trail for Manual Operations

| Field | Detail |
|---|---|
| **ID** | NFR-SEC-06 |
| **Summary** | Audit trail for manual operations |
| **Priority** | Must Have |
| **Definition** | When a manual operation is performed, the system shall maintain an immutable audit trail for all manual operations: check-ins (manual method), admin overrides, balance adjustments, clinical note creation/deactivation, and doctor visit note acknowledgments. The system shall capture operation details (user ID, timestamp, operation type, affected entities, changes), create an audit log record, save the audit log to database, and ensure the audit log cannot be modified. If audit log creation fails, the operation shall be rolled back. |

### NFR-SEC-07: OWASP Top 10 Protection

| Field | Detail |
|---|---|
| **ID** | NFR-SEC-07 |
| **Summary** | OWASP Top 10 protection |
| **Priority** | Must Have |
| **Definition** | When the system is configured with security middleware, it shall implement protections against all OWASP Top 10 (2021) vulnerability categories. The measurable acceptance criterion is: a structured code review or automated static analysis scan (e.g., using OWASP ZAP or Snyk) performed prior to first production deployment shall find zero Critical-severity findings and zero High-severity findings relating to the OWASP Top 10 categories. The specific controls required are: (1) A01 Broken Access Control — server-side RBAC on every endpoint (NFR-SEC-05); (2) A02 Cryptographic Failures — bcrypt passwords (NFR-SEC-01), TLS 1.2+ in transit (NFR-SEC-03), AES-256 at rest (NFR-SEC-04); (3) A03 Injection — express-mongo-sanitize strips NoSQL operators, all inputs validated; (4) A05 Security Misconfiguration — Helmet.js sets CSP, X-Frame-Options, HSTS, X-Content-Type-Options; (5) A06 Vulnerable Components — npm audit run in CI, zero High/Critical advisories allowed; (6) A07 Identification and Authentication Failures — account lockout (FR-AUTH-04), JWT rotation (NFR-SEC-02); (7) A08 Software and Data Integrity Failures — CSRF tokens for state-changing requests; (8) A10 Server-Side Request Forgery — CORS restricted to authorised origins. If security middleware fails to load, the request shall be rejected with 500 error. |

## Reliability Requirements (NFR-REL)

### NFR-REL-01: System Availability During Operating Hours

| Field | Detail |
|---|---|
| **ID** | NFR-REL-01 |
| **Summary** | System availability during operating hours |
| **Priority** | Must Have |
| **Definition** | When the system is deployed on Vercel and Railway, it shall maintain 99% availability during operating hours (8:00 AM – 8:00 PM Cairo time, Sunday through Thursday). Planned maintenance windows shall be announced in advance. The system shall run continuously, monitoring shall track uptime, availability shall be calculated for operating hours, downtime incidents shall be logged, and the target is ≥99% availability. During planned maintenance, availability may drop to 95% with advance notice. Unplanned outages may occur, and the system shall auto-recover within 5 minutes. |

### NFR-REL-02: Offline Check-in Queuing

| Field | Detail |
|---|---|
| **ID** | NFR-REL-02 |
| **Summary** | Offline check-in queuing |
| **Priority** | Must Have |
| **Definition** | When network connectivity is lost during check-in, the system shall queue check-in requests in browser localStorage. Queued check-ins must persist across page reloads and synchronize automatically when connectivity is restored. When check-in is attempted and network request fails, the system shall detect offline status, queue check-in data in localStorage, show "Queued for sync" message, and on network restore, auto-sync shall occur. If localStorage quota is full, the system shall display an error and prevent check-in. If queued data is corrupted, the system shall display an error and require manual retry. |

### NFR-REL-03: MongoDB Atlas Daily Automated Backups

| Field | Detail |
|---|---|
| **ID** | NFR-REL-03 |
| **Summary** | MongoDB Atlas daily automated backups |
| **Priority** | Must Have |
| **Definition** | When the MongoDB Atlas cluster is configured with backup enabled, the system shall rely on MongoDB Atlas daily automated backups for data recovery. Backups shall be retained for 30 days. Point-in-time recovery shall be available within the backup retention window. Atlas shall schedule daily backup, the backup shall complete automatically, the backup shall be retained for 30 days, point-in-time recovery shall be available for any time within the retention window, and admin can restore from backup if needed. If backup fails, Atlas shall send an alert to admin. |

## Usability Requirements (NFR-USAB)

### NFR-USAB-01: Arabic and English Language Support

| Field | Detail |
|---|---|
| **ID** | NFR-USAB-01 |
| **Summary** | Arabic and English language support |
| **Priority** | Must Have |
| **Definition** | When the system is configured with i18next translation files, it shall support complete Arabic and English language interfaces. Arabic shall be the default language for Egypt deployment. All UI elements, labels, messages, and error text shall be translatable. The system shall load translation files (ar.json, en.json), set default language to Arabic, allow users to toggle language, update UI immediately to selected language, and apply RTL layout for Arabic. If a translation key is missing, the system shall display the key name or fallback to English. If a translation file fails to load, the system shall default to English. |

### NFR-USAB-02: Mobile Device Responsiveness

| Field | Detail |
|---|---|
| **ID** | NFR-USAB-02 |
| **Summary** | Mobile device responsiveness |
| **Priority** | Must Have |
| **Definition** | When the frontend is built with Tailwind CSS responsive utilities, the system shall be fully responsive on mobile devices (phones and tablets). Layout shall adapt to screen size with touch-friendly controls. All features shall be accessible on mobile. The system shall detect screen size, apply appropriate layout via Tailwind responsive classes, size touch targets ≥44px for mobile, ensure text remains readable at mobile sizes, and make all features functional on mobile. QR scanning requires camera access which may be denied on some devices. |

### NFR-USAB-03: New User Training Time

| Field | Detail |
|---|---|
| **ID** | NFR-USAB-03 |
| **Summary** | New user training time |
| **Priority** | Should Have |
| **Definition** | When a user has basic computer literacy and printed training materials are available, new users shall be able to complete all three core tasks — (1) register a new patient, (2) perform a QR check-in, and (3) view the patient's attendance history — without assistance within 30 minutes of starting a guided walkthrough. This requirement is satisfied if ≥ 80% of a sample of at least 5 new staff members with basic computer literacy complete all three tasks unassisted within 30 minutes during acceptance testing. Users without computer literacy may require additional time. Complex tasks (contract management) are excluded from this criterion. |

### NFR-USAB-04: Accessibility Compliance

| Field | Detail |
|---|---|
| **ID** | NFR-USAB-04 |
| **Summary** | Accessibility compliance |
| **Priority** | Should Have |
| **Definition** | When the frontend is built with accessibility best practices, the system shall comply with WCAG 2.1 Level A accessibility standards. This includes keyboard navigation, screen reader compatibility, color contrast ratios, and focus indicators. All interactive elements shall be keyboard accessible, ARIA labels shall be provided for screen readers, color contrast ratio shall be ≥ 4.5:1, focus indicators shall be visible, and alt text shall be provided for images. QR code scanning requires visual capability. |

### NFR-USAB-05: Complete Bilingual Interface

| Field | Detail |
|---|---|
| **ID** | NFR-USAB-05 |
| **Summary** | Complete bilingual interface |
| **Priority** | Must Have |
| **Definition** | When translation files (ar.json, en.json) contain all required keys, the system shall provide complete translation coverage for all UI elements, including error messages, success messages, form labels, and navigation items. No hardcoded text shall remain untranslated. All text elements shall use translation keys, translation files shall contain all keys, missing translations shall trigger a build warning, and users shall see a fully translated interface in the selected language. If a translation is missing, fallback shall display English or the key name. Dynamic content (patient names) is not translated. |

## Scalability Requirements (NFR-SCALE)

### NFR-SCALE-01: Patient Record Capacity

| Field | Detail |
|---|---|
| **ID** | NFR-SCALE-01 |
| **Summary** | Patient record capacity |
| **Priority** | Must Have |
| **Definition** | When the MongoDB Atlas M0 cluster is configured, the system shall support up to 500 patient records without performance degradation. MongoDB Atlas M0 free tier (512MB) shall be sufficient for this capacity. As patient records are added and the database grows to 500 patients, query performance shall remain acceptable, storage usage shall be < 512MB, and the system shall operate normally. If capacity exceeds 500, upgrade to M2 tier may be required. If storage exceeds 512MB, database writes may fail. |

### NFR-SCALE-02: Attendance History Retention

| Field | Detail |
|---|---|
| **ID** | NFR-SCALE-02 |
| **Summary** | Attendance history retention |
| **Priority** | Must Have |
| **Definition** | When attendance records are created, the system shall retain attendance history indefinitely for reporting and audit purposes. Attendance records shall not be automatically deleted. When an attendance record is created, it shall be stored in database, never be auto-deleted, remain available for historical queries, and admin can export or archive if needed. Admin may manually archive old records to reduce storage. |

### NFR-SCALE-03: Multi-Branch Support Field

| Field | Detail |
|---|---|
| **ID** | NFR-SCALE-03 |
| **Summary** | Multi-branch support field |
| **Priority** | Should Have |
| **Definition** | When the database schema includes a branch field, the system shall include a branch field in the data model to enable future multi-location support. Current implementation is single-branch, but the data model shall be branch-ready. Patient records shall include a branch field (default: "main"), attendance records shall include a branch field, all queries shall filter by current branch, and future multi-branch deployment shall be possible without schema changes. |

## Maintainability Requirements (NFR-MAIN)

### NFR-MAIN-01: MVC Architecture with Service Layer

| Field | Detail |
|---|---|
| **ID** | NFR-MAIN-01 |
| **Summary** | MVC architecture with service layer |
| **Priority** | Must Have — *Rationale: Placing business logic directly in route handlers (a common shortcut) makes unit testing impossible without HTTP overhead, and makes it impossible to reuse logic across endpoints (e.g., the same balance-decrement logic needed by both QR and manual check-in). A dedicated service layer allows each business rule to be tested in isolation using mongodb-memory-server, and it ensures that future developers can change the transport layer (e.g., switch to GraphQL) without touching business logic.* |
| **Definition** | When the backend is structured with models, routes, controllers, and services, the system shall follow strict MVC architecture with a dedicated service layer. All business logic shall reside in the service layer, not in routes/controllers, to ensure maintainability and testability. When a request arrives at a route, the route shall call the controller, the controller shall call the service layer, the service layer shall contain business logic, the service layer shall interact with models, and the response shall be returned through layers. Violation of this architecture shall fail code review. |

### NFR-MAIN-02: Service Layer Unit Test Coverage

| Field | Detail |
|---|---|
| **ID** | NFR-MAIN-02 |
| **Summary** | Service layer unit test coverage |
| **Priority** | Must Have |
| **Definition** | When service layer functions are implemented, the system shall maintain ≥70% unit test coverage for the service layer. Tests shall use Jest and mongodb-memory-server for isolated testing. Service functions shall be written, unit tests shall be written for each function, tests shall run with Jest, a coverage report shall be generated, and coverage shall be ≥70%. If coverage <70%, additional tests must be written before deployment. Simple CRUD functions may have lower coverage if business logic is minimal. |

### NFR-MAIN-03: API Documentation in Postman Collection

| Field | Detail |
|---|---|
| **ID** | NFR-MAIN-03 |
| **Summary** | API documentation in Postman collection |
| **Priority** | Must Have |
| **Definition** | When API endpoints are implemented, all API endpoints shall be documented in a Postman collection with examples, request/response schemas, and authentication setup. The collection shall be kept in sync with code changes. When an API endpoint is created, a Postman request shall be added to the collection, the request shall include example body/params, the response schema shall be documented, and the collection shall be updated with each API change. |

## Flexibility Requirements (NFR-FLEX)

### NFR-FLEX-01: Cultural Localization Scope (Un-parochialness)

| Field | Detail |
|---|---|
| **ID** | NFR-FLEX-01 |
| **Summary** | Cultural localization scope |
| **Priority** | Must Have |
| **Definition** | The system is intentionally and explicitly scoped to the Egyptian market in its first release. The following Egypt-specific constraints are not defects but deliberate design decisions: phone numbers are validated against the Egyptian NTRA format `^01[0-2,5]\d{8}$` ([R02]); all monetary values are denominated in Egyptian Pounds (EGP) with no currency conversion; the default UI language is Arabic; the weekly schedule treats Saturday as the start of the week (Egypt standard); and the absence detection timezone is fixed to Africa/Cairo (UTC+2, [R03]). Any future internationalisation — different country phone formats, multi-currency, or additional timezones — shall require a new version of this document and corresponding schema changes. This requirement exists to make the cultural lock-in explicit and prevent accidental assumptions of broader applicability. |

### NFR-FLEX-02: Installability

| Field | Detail |
|---|---|
| **ID** | NFR-FLEX-02 |
| **Summary** | Installability |
| **Priority** | Must Have |
| **Definition** | The system shall be deployable to a production environment by a developer following the project README in under 60 minutes, starting from a clean machine with Node.js, npm, and Git installed. The deployment procedure shall consist of no more than 10 manual steps. Specifically: (1) the frontend shall be deployable to Vercel by connecting the GitHub repository and setting the required environment variables (VITE_API_URL); (2) the backend shall be deployable to Railway by connecting the GitHub repository and setting the required environment variables (MONGO_URI, JWT_SECRET, TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER, CLIENT_URL); (3) the MongoDB Atlas cluster shall be provisionable using the Atlas free-tier signup flow. All environment variables required for deployment shall be listed in the project's `.env.example` file. The system shall not require any manual database schema creation; all collections shall be created automatically by Mongoose on first run. |

### NFR-FLEX-03: Simultaneous Instance Support (Multiness)

| Field | Detail |
|---|---|
| **ID** | NFR-FLEX-03 |
| **Summary** | Simultaneous instance support |
| **Priority** | Must Have |
| **Definition** | The system shall support multiple simultaneous users performing independent check-ins on the same patient without data corruption. Specifically, if two receptionists attempt to check in the same patient at the same moment, exactly one check-in shall succeed and the other shall receive a zero-balance error (enforced by FR-CHK-09 atomic decrement). The system shall also support multiple simultaneous Socket.IO connections from different browsers without cross-room event leakage: an event emitted to the admin room shall not be received by clients connected to the physio room. This requirement is verified by a load test with at least 10 concurrent check-in requests to a patient with sessionBalance=1 — the final sessionBalance shall be exactly 0 and exactly one Attendance record shall be created. |

## Performance Throughput Requirements (NFR-PERF continued)

### NFR-PERF-05: API Throughput

| Field | Detail |
|---|---|
| **ID** | NFR-PERF-05 |
| **Summary** | API throughput |
| **Priority** | Must Have |
| **Definition** | The system shall sustain a minimum throughput of 30 API requests per second across all endpoints under a sustained 5-minute load test with 50 virtual users (matching NFR-PERF-04). The check-in endpoint (POST /api/checkin) shall sustain at least 10 requests per second independently. Error rate shall remain below 1% during this test. Response times shall remain within the thresholds defined in NFR-PERF-01 and NFR-PERF-02. This requirement is verified using a load-testing tool (e.g., k6 or Apache JMeter) against the Railway-deployed backend. If throughput falls below 30 req/s, the team shall investigate Railway resource limits and upgrade the service tier before production go-live. |

---


| Entity Name | Key Attributes | Data Type | Constraints |
|-------------|---------------|-----------|-------------|
| **Patient** | _id, name, phone, address, age, job, referringDoctor, injuryDescription, companyId, contractId, sessionBalance, maxSessionsPerDay, maxSessionsPerWeek, maxSessionsPerMonth, weeklySchedule, status, qrCode, selfPayPrice, photoUrl | ObjectId, String, String, String, Number, String, String, String, ObjectId, ObjectId, Number, Number, Number, Number, Array[String], Enum, String, Number, String | phone unique; status ∈ {active, on_hold, discharged}; sessionBalance ≥ 0; weeklySchedule ⊆ {Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday} |
| **User** | _id, phone, password, name, role, active, failedLoginAttempts, lockedUntil | ObjectId, String (unique), String (bcrypt), String, Enum, Boolean, Number, Date | phone unique; role ∈ {admin, receptionist, physio, patient}; failedLoginAttempts ≤ 5; lockedUntil nullable |
| **Company** | _id, name, contactPerson, active | ObjectId, String (unique), String, Boolean | name unique; contactPerson required |
| **Contract** | _id, companyId, packageSize, pricePerSession, active | ObjectId, ObjectId, Number, Number, Boolean | companyId references Company; packageSize ≥ 1; pricePerSession ≥ 0 |
| **Attendance** | _id, patientId, timestamp, method, checkedInBy, overrideReason, price, dayKey, excusedAbsence | ObjectId, ObjectId, Date, Enum, ObjectId, String, Number, String (YYYY-MM-DD), Boolean | patientId references Patient; method ∈ {qr, manual, excused}; checkedInBy references User; dayKey format YYYY-MM-DD |
| **ClinicalNote** | _id, patientId, body, severity, isActive, createdBy, createdAt, deactivatedBy, deactivatedAt | ObjectId, ObjectId, String, Enum, Boolean, ObjectId, Date, ObjectId, Date | patientId references Patient; severity ∈ {info, warning, critical}; createdBy references User |
| **DoctorVisitNote** | _id, patientId, visitDate, doctorType, instructions, acknowledged, acknowledgedBy, acknowledgedAt | ObjectId, ObjectId, Date, Enum, String, Boolean, ObjectId, Date | patientId references Patient; doctorType ∈ {orthopedic, personal_physician, other}; acknowledgedBy references User |
| **Alert** | _id, patientId, type, priority, message, active, acknowledged, acknowledgedBy, acknowledgedAt, resolved, resolvedBy, resolvedAt | ObjectId, ObjectId, Enum, Enum, String, Boolean, Boolean, ObjectId, Date, Boolean, ObjectId, Date | patientId references Patient; type ∈ {absence, low_balance, zero_balance, clinical}; priority ∈ {critical, warning, info} |
| **TreatmentProgram** | _id, patientId, modalities, isActive | ObjectId, ObjectId, Array[{type, duration, active}], Boolean | patientId references Patient; modality type ∈ {MAGN, TENS, LASER, IR, MASSAGE, US}; duration 1-120 minutes |
| **Modality** | type, duration, active | Enum, Number, Boolean | type ∈ {MAGN, TENS, LASER, IR, MASSAGE, US}; duration 1-120 minutes |

---

# Requirements Summary Table

| ID | Title | Type | Priority |
|---|---|---|---|
| FR-AUTH-01 | User Login with Phone and Password | Functional | Must Have |
| FR-AUTH-02 | JWT Access Token Refresh | Functional | Must Have |
| FR-AUTH-03 | User Logout and Session Termination | Functional | Must Have |
| FR-AUTH-04 | Failed Login Account Lockout | Functional | Must Have |
| FR-AUTH-05 | Self-Service Password Change | Functional | Must Have |
| FR-AUTH-06 | Admin Password Reset for Any User | Functional | Must Have |
| FR-AUTH-07 | Automatic Patient User Account Creation | Functional | Must Have |
| FR-AUTH-08 | Role-Based Dashboard Routing | Functional | Must Have |
| FR-AUTH-09 | Admin Staff Account Creation | Functional | Must Have |
| FR-AUTH-10 | Staff Account Information Update | Functional | Must Have |
| FR-AUTH-11 | Staff Account List View | Functional | Must Have |
| FR-AUTH-12 | Staff Account Activation and Deactivation | Functional | Should Have |
| FR-PAT-01 | New Patient Registration | Functional | Must Have |
| FR-PAT-02 | Patient Profile Detailed View | Functional | Must Have |
| FR-PAT-03 | Patient Profile Information Update | Functional | Must Have |
| FR-PAT-04 | Patient List with Search and Filter | Functional | Must Have |
| FR-PAT-05 | Patient Status Change | Functional | Must Have |
| FR-PAT-06 | Duplicate Phone Number Detection | Functional | Must Have |
| FR-PAT-07 | Patient QR Code Generation | Functional | Must Have |
| FR-PAT-08 | Manual Session Balance Adjustment | Functional | Must Have |
| FR-PAT-09 | Patient Session Limit Configuration | Functional | Must Have |
| FR-PAT-10 | Patient Weekly Schedule Configuration | Functional | Must Have |
| FR-PAT-11 | Patient Search by Phone Number | Functional | Must Have |
| FR-PAT-12 | Patient Search by Name | Functional | Must Have |
| FR-PAT-13 | Patient Record Deletion | Functional | Should Have |
| FR-PAT-14 | Patient Photo Upload | Functional | Could Have |
| FR-COMP-01 | Company/Insurer Registration | Functional | Must Have |
| FR-COMP-02 | Company List View | Functional | Must Have |
| FR-COMP-03 | Company Information Update | Functional | Must Have |
| FR-COMP-04 | Company Contract Creation | Functional | Must Have |
| FR-COMP-05 | Company Contract List | Functional | Must Have |
| FR-COMP-06 | Contract Deactivation | Functional | Must Have |
| FR-COMP-07 | Patient Contract Assignment | Functional | Must Have |
| FR-COMP-08 | Self-Pay Price Configuration | Functional | Must Have |
| FR-CHK-01 | QR Code Patient Check-in | Functional | Must Have |
| FR-CHK-02 | Manual Patient Check-in by Search | Functional | Must Have |
| FR-CHK-03 | Session Balance Validation at Check-in | Functional | Must Have |
| FR-CHK-04 | Daily Session Limit Validation | Functional | Must Have |
| FR-CHK-05 | Weekly Session Limit Validation | Functional | Must Have |
| FR-CHK-06 | Monthly Session Limit Validation | Functional | Must Have |
| FR-CHK-07 | Admin Override for Check-in Restrictions | Functional | Must Have |
| FR-CHK-08 | Attendance Record Creation | Functional | Must Have |
| FR-CHK-09 | Atomic Session Balance Decrement | Functional | Must Have |
| FR-CHK-10 | Check-in Confirmation Display | Functional | Must Have |
| FR-CHK-11 | Duplicate Check-in Prevention | Functional | Must Have |
| FR-CHK-12 | Excused Absence Recording | Functional | Must Have |
| FR-CHK-13 | Patient Attendance History View | Functional | Must Have |
| FR-CHK-14 | Offline Check-in Queuing | Functional | Must Have |
| FR-CHK-15 | Offline Check-in Queue Synchronization | Functional | Must Have |
| FR-CLN-01 | Clinical Note Creation | Functional | Must Have |
| FR-CLN-02 | Clinical Note Display at Check-in | Functional | Must Have |
| FR-CLN-03 | Clinical Note Acknowledgment per Session | Functional | Must Have |
| FR-CLN-04 | Clinical Note Deactivation | Functional | Must Have |
| FR-CLN-05 | Clinical Note Severity Classification | Functional | Must Have |
| FR-CLN-06 | Clinical Note History View | Functional | Should Have |
| FR-CLN-07 | Clinical Note Templates | Functional | Could Have |
| FR-DOC-01 | Doctor Visit Note Creation | Functional | Must Have |
| FR-DOC-02 | Unread Doctor Visit Note Display at Check-in | Functional | Must Have |
| FR-DOC-03 | Doctor Visit Note Acknowledgment | Functional | Must Have |
| FR-DOC-04 | Doctor Visit Note Check-in Blocking Gate | Functional | Must Have |
| FR-DOC-05 | Doctor Visit Note History View | Functional | Must Have |
| FR-TREAT-01 | Treatment Program Creation and Management | Functional | Must Have |
| FR-TREAT-02 | Treatment Program View | Functional | Must Have |
| FR-TREAT-03 | Treatment Program Deletion and History | Functional | Should Have |
| FR-ALERT-01 | Alert Creation for Absence | Functional | Must Have |
| FR-ALERT-02 | Alert Creation for Low Balance | Functional | Must Have |
| FR-ALERT-03 | Alert Creation for Zero Balance | Functional | Must Have |
| FR-ALERT-04 | Alert Creation for Clinical Notes | Functional | Must Have |
| FR-ALERT-05 | Alert Display on Dashboard | Functional | Must Have |
| FR-ALERT-06 | Alert Acknowledgment | Functional | Must Have |
| FR-ALERT-07 | Alert Resolution | Functional | Must Have |
| FR-ALERT-08 | Alert Auto-Archive | Functional | Could Have |
| FR-ALERT-09 | Alert Priority Classification | Functional | Must Have |
| FR-ALERT-10 | Alert Notification Push | Functional | Must Have |
| FR-ABSENCE-01 | Daily Absence Detection Job | Functional | Must Have |
| FR-ABSENCE-02 | Consecutive Absence Counting | Functional | Must Have |
| FR-ABSENCE-03 | Absence Alert Trigger | Functional | Must Have |
| FR-ABSENCE-04 | SMS Notification for Absence | Functional | Must Have |
| FR-ABSENCE-05 | Absence Detection Timezone Configuration | Functional | Must Have |
| FR-ABSENCE-06 | Excused Absence Exclusion | Functional | Must Have |
| FR-ABSENCE-07 | Absence History View | Functional | Must Have |
| FR-ABSENCE-08 | Absence Report Generation | Functional | Could Have |
| FR-DASH-01 | Admin Dashboard Overview | Functional | Must Have |
| FR-DASH-02 | Patient Statistics Display | Functional | Must Have |
| FR-DASH-03 | Today's Check-ins Display | Functional | Must Have |
| FR-DASH-04 | Active Alerts Display | Functional | Must Have |
| FR-DASH-05 | Quick Patient Search | Functional | Must Have |
| FR-DASH-06 | Quick Check-in Access | Functional | Must Have |
| FR-DASH-07 | Physiotherapist Dashboard Overview | Functional | Must Have |
| FR-DASH-08 | Today's Patients List | Functional | Must Have |
| FR-DASH-09 | Patient Session Details View | Functional | Must Have |
| FR-DASH-10 | Clinical Notes Quick Access | Functional | Must Have |
| FR-DASH-11 | Dashboard Real-time Updates | Functional | Must Have |
| FR-DASH-12 | Dashboard Language Switching | Functional | Must Have |
| FR-DASH-13 | Dashboard Customization | Functional | Could Have |
| FR-PORTAL-01 | Patient Portal Login | Functional | Must Have |
| FR-PORTAL-02 | Patient Profile View | Functional | Must Have |
| FR-PORTAL-03 | Session Balance Display | Functional | Must Have |
| FR-PORTAL-04 | Treatment Program View | Functional | Must Have |
| FR-PORTAL-05 | Attendance History View | Functional | Must Have |
| FR-PORTAL-06 | Clinical Notes Read-Only View | Functional | Must Have |
| FR-PORTAL-07 | Portal Password Change | Functional | Must Have |
| FR-PORTAL-08 | Portal Language Switching | Functional | Must Have |
| FR-PORTAL-09 | Portal Mobile Responsiveness | Functional | Must Have |
| FR-PORTAL-10 | Portal Read-Only Restriction | Functional | Must Have |
| FR-AUDIT-01 | Comprehensive Audit Log Creation | Functional | Must Have |
| FR-AUDIT-02 | Audit Log View and Filtering | Functional | Must Have |
| FR-AUDIT-03 | Audit Log Export and Retention | Functional | Could Have |
| FR-OFFLINE-01 | Offline Check-in Queue Creation and Storage | Functional | Must Have |
| FR-OFFLINE-02 | Offline Queue Validation and Synchronization | Functional | Must Have |
| FR-OFFLINE-03 | Offline Queue Status Display and Manual Retry | Functional | Must Have |
| FR-REAL-01 | Socket.IO Connection and Room Management | Functional | Must Have |
| FR-REAL-02 | Real-time Event Push (Alerts, Check-ins, Updates) | Functional | Must Have |
| FR-I18N-01 | Bilingual Language Support | Functional | Must Have |
| FR-I18N-02 | Language Switching and RTL/LTR Layout | Functional | Must Have |
| FR-I18N-03 | Data Localization (Dates, Numbers, Currency) | Functional | Must Have |
| FR-SEC-01 | Rate Limiting and DDoS Protection | Functional | Must Have |
| FR-SEC-02 | Input Validation and Injection Prevention | Functional | Must Have |
| FR-SEC-03 | CSRF Protection and Security Headers | Functional | Must Have |
| EXCLUDED-01 | Video Conferencing Integration | Could Have | Could Have |
| EXCLUDED-02 | EHR System Integration | Could Have | Could Have |
| EXCLUDED-03 | Payment Processing Integration | Could Have | Could Have |
| EXCLUDED-04 | Inventory Management | Could Have | Could Have |
| EXCLUDED-05 | Staff Scheduling or Shift Management | Could Have | Could Have |
| EXCLUDED-06 | Appointment Booking or Calendar Management | Could Have | Could Have |
| EXCLUDED-07 | Insurance Claims Processing or Submission | Could Have | Could Have |
| EXCLUDED-08 | Patient Progress Tracking or Outcome Measurement Tools | Could Have | Could Have |
| EXCLUDED-09 | Integration with Medical Imaging Systems (X-rays, MRIs) | Could Have | Could Have |
| EXCLUDED-10 | Multi-Location or Franchise Management | Could Have | Could Have |
| EXCLUDED-11 | Mobile Applications (Native iOS/Android Apps) | Could Have | Could Have |
| EXCLUDED-12 | Email Notifications (SMS Only) | Could Have | Could Have |
| EXCLUDED-13 | Social Media Integration | Could Have | Could Have |
| EXCLUDED-14 | Patient Feedback or Survey Collection | Could Have | Could Have |
| EXCLUDED-15 | Integration with Accounting or Financial Software | Could Have | Could Have |
| NFR-PERF-01 | QR Check-in Response Time | Non-Functional | Must Have |
| NFR-PERF-02 | Dashboard Page Load Time | Non-Functional | Must Have |
| NFR-PERF-03 | Absence Alert Detection Delay | Non-Functional | Must Have |
| NFR-PERF-04 | Concurrent User Support | Non-Functional | Must Have |
| NFR-SEC-01 | Password Storage Security | Non-Functional | Must Have |
| NFR-SEC-02 | JWT Token Expiry and Rotation | Non-Functional | Must Have |
| NFR-SEC-03 | HTTPS/TLS 1.2+ for Data in Transit | Non-Functional | Must Have |
| NFR-SEC-04 | MongoDB Atlas Encryption at Rest | Non-Functional | Must Have |
| NFR-SEC-05 | Server-Side Role-Based Authorization | Non-Functional | Must Have |
| NFR-SEC-06 | Audit Trail for Manual Operations | Non-Functional | Must Have |
| NFR-SEC-07 | OWASP Top 10 Protection | Non-Functional | Must Have |
| NFR-REL-01 | System Availability During Operating Hours | Non-Functional | Must Have |
| NFR-REL-02 | Offline Check-in Queuing | Non-Functional | Must Have |
| NFR-REL-03 | MongoDB Atlas Daily Automated Backups | Non-Functional | Must Have |
| NFR-USAB-01 | Arabic and English Language Support | Non-Functional | Must Have |
| NFR-USAB-02 | Mobile Device Responsiveness | Non-Functional | Must Have |
| NFR-USAB-03 | New User Training Time | Non-Functional | Should Have |
| NFR-USAB-04 | Accessibility Compliance | Non-Functional | Should Have |
| NFR-USAB-05 | Complete Bilingual Interface | Non-Functional | Must Have |
| NFR-SCALE-01 | Patient Record Capacity | Non-Functional | Must Have |
| NFR-SCALE-02 | Attendance History Retention | Non-Functional | Must Have |
| NFR-SCALE-03 | Multi-Branch Support Field | Non-Functional | Should Have |
| NFR-MAIN-01 | MVC Architecture with Service Layer | Non-Functional | Must Have |
| NFR-MAIN-02 | Service Layer Unit Test Coverage | Non-Functional | Must Have |
| NFR-MAIN-03 | API Documentation in Postman Collection | Non-Functional | Must Have |
| NFR-FLEX-01 | Cultural Localization Scope (Un-parochialness) | Non-Functional | Must Have |
| NFR-FLEX-02 | Installability | Non-Functional | Must Have |
| NFR-FLEX-03 | Simultaneous Instance Support (Multiness) | Non-Functional | Must Have |
| NFR-PERF-05 | API Throughput | Non-Functional | Must Have |

---

## MoSCoW Priority Summary

| Priority | Functional | Non-Functional | Could Have | Total |
|----------|------------|----------------|-------------|-------|
| **Must Have** | 100 | 21 | 0 | 121 |
| **Should Have** | 15 | 3 | 0 | 18 |
| **Could Have** | 21 | 0 | 0 | 21 |
| **Total** | 121 | 24 | 0 | 145 |

**Total Requirements: 121 Functional + 24 Non-Functional = 145 Total Requirements (plus 15 Could Have scope exclusions listed above)**

(v1.2 additions: NFR-FLEX-01 Cultural Localization Scope, NFR-FLEX-02 Installability, NFR-FLEX-03 Simultaneous Instance Support, NFR-PERF-05 API Throughput — 4 new NFRs added to address previously unspecified Withall pattern categories: Un-parochialness, Installability, Multiness, and Throughput.)*

This document's structure follows Stephen Withall's *Software Requirement Patterns* (Microsoft Press, 2007) [R01], Chapter 2. Each individual requirement follows Withall's prescribed four-field format: ID, Summary, Priority, and Definition written as formal 'shall' statements.
