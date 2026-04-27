# Life Sport — Requirements Specification
## All Functional and Non-Functional Requirements
### CS347 | MSA University | 2026

> **Note:** This document is the master requirements reference. Written using Waterfall methodology — requirements are frozen per phase before development begins.

---

## Functional Requirements

---

### FR-01: Patient Registration

| Field | Detail |
|---|---|
| **ID** | FR-01 |
| **Title** | Patient Registration and Profile Management |
| **Priority** | Must Have |
| **Actor** | Admin |
| **Description** | The system shall allow admin to register a new patient with: full name, Egyptian phone number, address, age, job title, referring doctor name, injury description, assigned company/insurer, and weekly session schedule. The system shall generate a unique patient ID and a printable QR code upon registration. Admin also sets the patient's custom session limits at registration time. |
| **Precondition** | Admin is authenticated and logged in |
| **Main Flow** | 1. Admin opens "New Patient" form → 2. Fills in all required fields → 3. Links patient to a company contract → 4. Sets patient's custom session limits (max per day, per week, per month) → 5. System saves the profile → 6. System generates and displays patient QR code |
| **Postcondition** | Patient profile is created; QR code is generated and ready to print |
| **Alternative Flow** | If the company is not yet registered, admin is prompted to add it before completing registration |
| **Exception** | If a phone number already exists in the system, admin receives a warning but may continue with confirmation |

---

### FR-02: QR Code Attendance Check-in

| Field | Detail |
|---|---|
| **ID** | FR-02 |
| **Title** | QR Code Check-in |
| **Priority** | Must Have |
| **Actor** | Admin |
| **Description** | The system shall allow the receptionist to scan a patient's QR code using the device camera. Upon a successful scan, the system shall record the attendance, decrement the patient's session balance by 1, and display any active clinical notes and unread doctor visit notes for that patient. |
| **Precondition** | Patient is registered and has a session balance greater than 0 |
| **Main Flow** | 1. Admin opens QR scanner → 2. Scans patient QR code → 3. System identifies patient → 4. System checks admin-defined session limits → 5. System records attendance with timestamp → 6. Session balance decremented by 1 → 7. Active clinical notes and unread doctor visit notes appear as popups on physio dashboard |
| **Postcondition** | Attendance is logged; balance is updated; notes are displayed to physio |
| **Alternative Flow** | If patient balance = 0 or an admin-defined limit is reached, check-in is blocked and admin is notified |
| **Exception** | If network is unavailable, the system queues the check-in and syncs when connection is restored |

---

### FR-03: Manual Attendance Check-in

| Field | Detail |
|---|---|
| **ID** | FR-03 |
| **Title** | Manual Attendance Check-in |
| **Priority** | Must Have |
| **Actor** | Admin |
| **Description** | The system shall allow the admin to manually record a patient's attendance by searching for the patient by name or phone number. This is the standard method for patients who do not interact with the system themselves. All manual check-ins are flagged with the admin's user ID for audit purposes. |
| **Precondition** | Admin is authenticated; patient exists in the system |
| **Main Flow** | 1. Admin searches patient by name or phone → 2. Opens patient profile → 3. Clicks "Check In Manually" → 4. System validates admin-defined session limits → 5. System records attendance with "manual" flag and admin's user ID → 6. Session balance decremented |
| **Postcondition** | Attendance is recorded with audit flag; balance is updated |
| **Exception** | If the patient has already reached their daily check-in limit, system displays a warning before allowing an additional check-in |

---

### FR-04: Company Contract Management

| Field | Detail |
|---|---|
| **ID** | FR-04 |
| **Title** | Company and Insurance Contract Management |
| **Priority** | Must Have |
| **Actor** | Admin |
| **Description** | The system shall allow admin to register companies or insurance providers with fully customizable pricing contracts. The admin defines the package size (any number of sessions — e.g., 7, 10, 20, or any other amount) and the price per session in EGP. Package sizes are not fixed by the system — the admin has full control, as different companies have different agreements with the center. |
| **Precondition** | Admin is authenticated |
| **Main Flow** | 1. Admin opens "Companies" → 2. Adds company name and contact person → 3. Enters custom package size (admin-defined number of sessions) → 4. Enters price per session in EGP → 5. Saves contract → 6. Contract is available to link to patients |
| **Postcondition** | Company contract saved with admin-defined package size and pricing |
| **Business Rule** | Package sizes are fully admin-defined. The same company may have multiple contracts with different package sizes (e.g., a 7-session contract and a 20-session contract). There are no system-enforced fixed package sizes. |
| **Exception** | If a pricing contract is updated, only new session packages use the new price. Existing purchased packages retain the price at time of purchase |

---

### FR-05: Session Balance and Limit Management

| Field | Detail |
|---|---|
| **ID** | FR-05 |
| **Title** | Session Balance Tracking and Admin-Defined Limit Enforcement |
| **Priority** | Must Have |
| **Actor** | System, Admin |
| **Description** | The system shall maintain an accurate session balance for each patient. The balance is decremented by 1 with each check-in. Session limits (maximum sessions per day, per week, and per month) are set by the admin per individual patient — they are NOT hardcoded by the system. This is required because some patients (e.g., ACL rehabilitation) may attend 2 sessions per day — one physiotherapy session and one rehabilitation session — and may legitimately reach 24 or more sessions per month. |
| **Precondition** | Patient has a linked company contract; admin has configured the patient's session limits |
| **Main Flow** | 1. Admin sets patient's limits: max sessions per day, per week, per month → 2. Admin adds a session package (any quantity) to patient → 3. Balance increases → 4. Each check-in decrements balance by 1 → 5. When balance ≤ 2, system creates "Low Balance" alert → 6. When balance = 0 or any admin-defined limit is reached → check-in is blocked |
| **Postcondition** | Balance is always accurate; limits enforced per admin configuration |
| **Business Rule** | All session limits are admin-controlled per patient. The system enforces whatever limits the admin sets. No hardcoded system-level maximum exists. |
| **Example** | Patient A (standard physio): max 1/day, 3/week, 12/month. Patient B (ACL rehab): max 2/day (PT + rehab), 6/week, 24/month. Both are valid configurations. |

---

### FR-06: Clinical Notes Dashboard Alerts

| Field | Detail |
|---|---|
| **ID** | FR-06 |
| **Title** | Clinical Notes as Real-Time Alerts |
| **Priority** | Must Have |
| **Actor** | Admin, Physiotherapist |
| **Description** | The system shall allow admin or physio to attach internal clinical notes to a patient profile. When that patient checks in, the physiotherapist's dashboard displays the active notes as a visible popup. Notes have severity levels: Info, Warning, and Critical. These are internal staff observations, distinct from doctor visit notes (FR-08). |
| **Precondition** | Patient has at least one active clinical note; patient checks in |
| **Main Flow** | 1. Admin/Physio adds a note to the patient profile → 2. Sets severity (Info / Warning / Critical) → 3. When patient checks in → 4. Note appears as popup on physio dashboard → 5. Physio acknowledges → 6. Note stays active until manually deactivated |
| **Postcondition** | Physio is informed of all critical internal instructions at the moment of patient arrival |
| **Example Notes** | "ACL — apply ice post-session", "Patient has pacemaker — do NOT use TENS", "No knee flexion beyond 90°" |

---

### FR-07: Consecutive Absence Alert

| Field | Detail |
|---|---|
| **ID** | FR-07 |
| **Title** | Automated Absence Alert |
| **Priority** | Must Have |
| **Actor** | System (automated) → Admin |
| **Description** | The system shall automatically detect when a patient misses 2 or more consecutive scheduled sessions based on their assigned weekly schedule, and create a dashboard alert for the admin. An optional SMS notification is sent to the patient's registered Egyptian phone number. |
| **Precondition** | Patient has an assigned weekly schedule (e.g., Mon / Wed / Fri) |
| **Main Flow** | 1. Admin assigns patient's weekly session days → 2. System checks attendance daily → 3. If 2 consecutive expected sessions have no check-in → 4. System creates alert on admin dashboard → 5. Optional: SMS sent to patient's phone |
| **Postcondition** | Alert visible on dashboard; admin can mark as "Contacted" or "Patient On Hold" |
| **Exception** | Sessions marked "Excused Absence" by admin do not count. Alerts suppressed for patients with status "On Hold" or "Discharged" |

---

### FR-08: Doctor Visit Notes

| Field | Detail |
|---|---|
| **ID** | FR-08 |
| **Title** | Patient Doctor Visit Notes |
| **Priority** | Must Have |
| **Actor** | Admin (on behalf of patient) |
| **Description** | The system shall allow the admin to record a note on behalf of a patient about their most recent visit to their personal doctor or orthopedic surgeon. The note captures the visit date, doctor type, and the medical instructions given. When the patient next checks in, these notes appear as an unread alert on the physiotherapist's and rehabilitation captain's dashboards — ensuring Life Sport staff are aware of any new external medical instructions before starting the next session. This prevents staff from continuing a session plan that has been changed by the referring doctor. |
| **Precondition** | Patient profile exists; patient visited their personal/orthopedic doctor and relayed new instructions to reception |
| **Main Flow** | 1. Reception opens patient profile → 2. Clicks "Add Doctor Visit Note" → 3. Enters: visit date, doctor type (orthopedic / personal physician / other), instructions given by the doctor → 4. Note saved and marked "unread" → 5. At patient's next check-in → 6. Note displayed prominently on physio and rehab captain dashboards as an unread banner → 7. Staff reads and acknowledges before proceeding with session |
| **Postcondition** | Life Sport staff are informed of the latest external medical instructions before any new session begins |
| **Business Rule** | Doctor visit notes (FR-08) are distinct from clinical notes (FR-06). Clinical notes = internal staff observations. Doctor visit notes = external instructions from the patient's referring doctor. Both surface at check-in but are shown in separate labeled sections. |
| **Example** | Patient returns from orthopedic follow-up after ACL surgery. Doctor said: "Full weight bearing now allowed — increase resistance exercises." Reception enters this. At next check-in, rehab captain sees it immediately before starting the session. |
| **Exception** | Note remains flagged as unread until a staff member explicitly acknowledges it — even if patient checks in multiple times |

---

### FR-09: Treatment Program Management

| Field | Detail |
|---|---|
| **ID** | FR-09 |
| **Title** | Patient Treatment Program |
| **Priority** | Must Have |
| **Actor** | Admin, Physiotherapist |
| **Description** | The system shall store and display the prescribed treatment modalities per patient, matching the physical therapy tracking card. Available modalities: MAGN, TENS, LASER, IR, MASSAGE, US. Each modality has a duration in minutes and an active/inactive toggle. |
| **Precondition** | Patient profile exists |
| **Main Flow** | 1. Admin/Physio opens patient profile → 2. Selects applicable modalities → 3. Enters duration per modality (e.g., MASSAGE 5 min, MAGN 15 min) → 4. Marks active or inactive → 5. Program saved and displayed at every check-in |
| **Postcondition** | Treatment program visible on physio dashboard at every check-in |

---

### FR-10: Admin Dashboard

| Field | Detail |
|---|---|
| **ID** | FR-10 |
| **Title** | Admin Dashboard and Reporting |
| **Priority** | Must Have |
| **Actor** | Admin |
| **Description** | The system shall provide a central dashboard showing: today's checked-in patients, all active alerts (absence, low balance, clinical notes, unread doctor visit notes), patients with zero session balance, and a monthly billing summary per company. |
| **Main Flow** | Admin logs in → lands on dashboard → all critical stats visible without sub-page navigation |
| **Postcondition** | Admin has a complete operational picture of the center in one view |

---

### FR-11: Authentication and System Access

| Field | Detail |
|---|---|
| **ID** | FR-11 |
| **Title** | Role-Based Authentication |
| **Priority** | Must Have |
| **Actor** | Admin, Physiotherapist, Patient |
| **Description** | The system shall authenticate all users using their Egyptian phone number and a password. Staff accounts (Admin and Physiotherapist) are created by the Admin only. Patient accounts are created by the Admin during patient registration — the Admin manually sets the patient's phone number as their username and chooses their initial password at the time of registration. All three roles log in through the same login screen; the system routes each to their respective dashboard based on their role. |
| **Precondition** | Account exists in the system; Admin has set the password during registration |
| **Main Flow** | 1. User enters Egyptian phone number (010x, 011x, 012x, or 015x) and password → 2. System verifies credentials → 3. JWT token issued with role claim (admin / physio / patient) → 4. User redirected to their role-specific dashboard → 5. All API requests validated against token and role |
| **Roles** | **Admin**: full access — patient CRUD, check-in, contracts, alerts, billing, doctor visit notes. **Physiotherapist**: read patient data, write and acknowledge clinical notes, view doctor visit notes, acknowledge alerts. **Patient**: read-only access to their own dashboard (FR-12) — session balance, attendance history, treatment program, doctor visit notes. |
| **Postcondition** | User authenticated and redirected to their dashboard; access limited to role permissions |
| **Exception** | 5 consecutive failed attempts → account locked for 15 minutes. Phone must match Egyptian mobile format: 010, 011, 012, or 015 followed by 8 digits. Admin can reset any user's password at any time. |

---

### FR-12: Patient Dashboard

| Field | Detail |
|---|---|
| **ID** | FR-12 |
| **Title** | Patient Self-Service Dashboard |
| **Priority** | Must Have |
| **Actor** | Patient |
| **Description** | The system shall provide a read-only personal dashboard for patients, accessible by logging in with their registered Egyptian phone number and password. The dashboard displays all information relevant to the patient's treatment at Life Sport — giving them visibility into their own care without requiring them to call or visit in person. |
| **Precondition** | Patient account has been created by Admin during registration; patient knows their phone number and password |
| **Main Flow** | 1. Patient logs in with phone number + password → 2. System verifies credentials and confirms role = patient → 3. Patient is redirected to their personal dashboard → 4. Dashboard displays: remaining session balance, full attendance history (dates, method QR/manual), current treatment program (modalities and durations), active clinical notes relevant to them, and doctor visit notes entered by reception |
| **Postcondition** | Patient can view all their own data; no data can be modified by the patient |
| **Dashboard Sections** | **Session Balance**: remaining sessions + package type. **Attendance History**: list of all past check-ins with date and method. **Treatment Program**: active modalities (MAGN, TENS, LASER, IR, MASSAGE, US) with durations. **Doctor Visit Notes**: notes entered by reception about their last referring doctor visit. |
| **Business Rule** | Patient can only view their own data. No cross-patient data access. All write operations (check-in, notes, balance) remain exclusively with Admin and Physio. |
| **Exception** | If the patient's account has been deactivated by Admin, login is blocked and a message is displayed to contact the center |

---

## Non-Functional Requirements

---

### NFR-01: Performance

| ID | Requirement | Measurable Target |
|---|---|---|
| NFR-01.1 | QR check-in response time | ≤ 1.5 seconds from scan to screen confirmation |
| NFR-01.2 | Dashboard page load time | ≤ 2 seconds on a 10 Mbps connection |
| NFR-01.3 | Absence alert detection delay | Alert generated within 2 hours of the missed session window |
| NFR-01.4 | Concurrent users supported | System handles ≥ 50 concurrent sessions without performance degradation |

---

### NFR-02: Security

| ID | Requirement | Measurable Target |
|---|---|---|
| NFR-02.1 | Password storage | All passwords hashed using bcrypt with a minimum of 10 salt rounds |
| NFR-02.2 | Authentication tokens | JWT tokens with expiry ≤ 8 hours; refresh token rotation on every session |
| NFR-02.3 | Data in transit | All communication over HTTPS/TLS 1.2 or higher |
| NFR-02.4 | Data at rest | Patient data in MongoDB Atlas with encryption at rest enabled |
| NFR-02.5 | Authorization | Role-based access enforced server-side on every API endpoint |
| NFR-02.6 | Audit trail | Every manual check-in and admin override logged with user ID, action, and timestamp |
| NFR-02.7 | OWASP compliance | Protection against XSS, NoSQL injection, CSRF via Helmet.js and express-mongo-sanitize |

---

### NFR-03: Reliability and Availability

| ID | Requirement | Measurable Target |
|---|---|---|
| NFR-03.1 | System uptime | ≥ 99% during operating hours (8:00 AM – 8:00 PM Cairo time, UTC+2) |
| NFR-03.2 | Offline resilience | Manual check-in queued locally during outage; syncs on reconnect |
| NFR-03.3 | Data backup | MongoDB Atlas daily automated backups; 7-day retention |

---

### NFR-04: Usability

| ID | Requirement | Measurable Target |
|---|---|---|
| NFR-04.1 | Language | Bilingual: Arabic (primary) and English |
| NFR-04.2 | Mobile responsiveness | All screens usable on screen width ≥ 375px |
| NFR-04.3 | Training time | New receptionist performs core operations within 30 minutes of first use |
| NFR-04.4 | Accessibility | Text contrast ratio ≥ 4.5:1; all interactive elements keyboard-navigable |
| NFR-04.5 | Bilingual interface | The entire system supports both Arabic and English — users can switch between the two languages at any time via a language toggle. All labels, alerts, and dashboard content are fully translated in both languages. |

---

### NFR-05: Scalability

| ID | Requirement | Measurable Target |
|---|---|---|
| NFR-05.1 | Patient record capacity | ≥ 5,000 patient records without degradation |
| NFR-05.2 | Attendance history | Logs retained for minimum 3 years |
| NFR-05.3 | Multi-branch readiness | `branch_id` field reserved in data model for future expansion |

---

### NFR-06: Maintainability

| ID | Requirement | Measurable Target |
|---|---|---|
| NFR-06.1 | Architecture | MVC enforced: business logic only in service classes |
| NFR-06.2 | Test coverage | ≥ 70% unit test coverage for service-layer functions |
| NFR-06.3 | API documentation | All endpoints in shared Postman collection, updated each phase |

---

## Requirements Summary Table

| ID | Title | Type | Priority |
|---|---|---|---|
| FR-01 | Patient Registration | Functional | Must Have |
| FR-02 | QR Code Check-in | Functional | Must Have |
| FR-03 | Manual Check-in | Functional | Must Have |
| FR-04 | Company Contract Management | Functional | Must Have |
| FR-05 | Session Balance and Limit Management | Functional | Must Have |
| FR-06 | Clinical Notes Dashboard Alerts | Functional | Must Have |
| FR-07 | Consecutive Absence Alert | Functional | Must Have |
| FR-08 | Doctor Visit Notes | Functional | Must Have |
| FR-09 | Treatment Program Management | Functional | Must Have |
| FR-10 | Admin Dashboard | Functional | Must Have |
| FR-11 | Authentication and System Access | Functional | Must Have |
| FR-12 | Patient Self-Service Dashboard | Functional | Must Have |
| NFR-01 | Performance | Non-Functional | Must Have |
| NFR-02 | Security | Non-Functional | Must Have |
| NFR-03 | Reliability and Availability | Non-Functional | Must Have |
| NFR-04 | Usability | Non-Functional | Must Have |
| NFR-05 | Scalability | Non-Functional | Should Have |
| NFR-06 | Maintainability | Non-Functional | Should Have |
