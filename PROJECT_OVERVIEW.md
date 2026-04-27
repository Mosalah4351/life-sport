# PROJECT_OVERVIEW.md — Life Sport
## System Overview and Design Reference
### CS347 | MSA University 2026

---

## 1. What Is Life Sport?

Life Sport is a full-stack web application that digitizes the daily operations of a physical therapy center in Egypt. It replaces paper-based patient tracking cards with a centralized MERN-stack platform serving three user roles: Admin/Receptionist, Physiotherapist, and Patient.

The system covers 12 functional requirements: patient registration with QR code generation, attendance check-in (QR and manual), flexible company billing contracts, admin-defined session limits per patient, clinical note alerts, doctor visit note tracking, automated absence detection, treatment program management, an admin dashboard, and a read-only patient portal.

---

## 2. Problem → Solution

| Paper-Based Problem | Life Sport Solution |
|---|---|
| Session count errors from manual cards | QR scan = guaranteed single decrement; manual = audited with admin ID |
| Physio misses critical instructions | Clinical notes pop up on physio dashboard at every check-in |
| No follow-up when patients stop coming | Cron job detects 2 consecutive missed sessions and alerts admin |
| Fixed billing packages don't match all companies | Admin defines any package size and EGP price per contract |
| ACL rehab patients exceed 3-session weekly cap | Session limits are fully admin-defined per patient — no hardcoded caps |
| Physio unaware of orthopedic surgeon's latest instructions | Doctor visit notes entered by reception, shown at next check-in |
| Patients can't check their own history without calling in | Read-only patient portal: balance, history, notes, treatment program |
| Many patients have no email or smartphone | Login by Egyptian phone number + password (admin sets password) |

---

## 3. User Roles

| Role | Access | Login |
|---|---|---|
| Admin / Receptionist | Full: patient CRUD, check-in, contracts, session limits, alerts, billing, notes | Phone + password |
| Physiotherapist / Rehab Captain | Read patient profiles, write clinical notes, acknowledge notes and alerts | Phone + password |
| Patient | Read-only own dashboard: balance, history, treatment, visit notes | Phone + password (set by Admin) |

---

## 4. Core Features

### FR-01 — Patient Registration
Admin registers a patient with full profile: name, Egyptian phone, address, age, job, referring doctor, injury description, company contract link, weekly schedule, and custom session limits (max/day, max/week, max/month). System generates a unique QR code on save.

### FR-02 — QR Code Check-in
Receptionist scans patient QR with device camera. System validates limits → decrements balance → triggers clinical note and doctor visit note popups on physio dashboard. Offline queue syncs when connection restores.

### FR-03 — Manual Check-in
Admin searches patient by name or phone. Same limit validation and balance decrement as QR. Flagged with admin user ID for full audit trail.

### FR-04 — Company Contract Management
Admin registers companies with fully custom contracts: any package size (7, 10, 20, or any number) and price in EGP. Same company can hold multiple contracts. No system-level fixed sizes.

### FR-05 — Session Balance and Admin-Defined Limits
Balance decrements by 1 per check-in. Admin sets per-patient daily/weekly/monthly limits — no hardcoded system cap. ACL rehab patients can be configured for 2/day, 6/week, 24/month. Low balance alert triggers at ≤ 2 sessions remaining.

### FR-06 — Clinical Notes (Internal)
Admin or physio attaches notes with severity Info / Warning / Critical. Pops up on physio dashboard at every check-in. Stays active until manually deactivated. Example: "Pacemaker — do NOT use TENS".

### FR-07 — Absence Detector
Daily cron job (Africa/Cairo timezone) checks attendance against each patient's weekly schedule. 2 consecutive missed sessions → admin dashboard alert + optional SMS to patient's phone.

### FR-08 — Doctor Visit Notes (External)
Admin records what the patient's personal doctor or orthopedic surgeon said at their last appointment: visit date, doctor type, instructions. Shown as unread banner on physio and rehab captain dashboard at next check-in. Must be explicitly acknowledged before session proceeds.

### FR-09 — Treatment Program
Admin or physio assigns modalities per patient: MAGN, TENS, LASER, IR, MASSAGE, US — each with a duration in minutes and active/inactive toggle. Displayed at every check-in.

### FR-10 — Admin Dashboard
Central view: today's check-ins, all active alerts (absence, low balance, unread notes), patients with zero balance, and monthly billing summary per company.

### FR-11 — Authentication
All users log in with Egyptian phone number (010x/011x/012x/015x) + password. Admin creates all accounts and sets initial passwords. JWT with 8-hour expiry. 5 failed attempts → 15-minute lockout.

### FR-12 — Patient Self-Service Dashboard
Read-only portal for patients. Sections: remaining balance, full attendance history, active treatment program, and doctor visit notes. No patient can modify any data.

---

## 5. Architecture

```
Client (React + Vite)
       │  HTTP (Axios + JWT)       WebSocket (Socket.IO)
       ▼                                    ▼
Express.js API Server ──────── Socket.IO Server
       │
       ▼
  Route Layer  →  Middleware (auth, role, sanitize, rateLimit)
       │
       ▼
  Controller Layer  (thin — delegates to service)
       │
       ▼
  Service Layer  (all business logic)
       │
       ├── EventBus (Observer) ──→ alertHandler ──→ Socket.IO push
       │
       ▼
  Mongoose ODM
       │
       ▼
MongoDB Atlas (cloud)
```

---

## 6. Key MongoDB Schema Decisions

### Patient — admin-defined limits, no hardcoded cap
```js
{
  name: String,
  phone: String,              // Egyptian format: 01xxxxxxxxx
  sessionBalance: Number,
  sessionLimits: {
    maxPerDay:   Number,      // admin-set e.g. 1 or 2
    maxPerWeek:  Number,      // admin-set e.g. 3 or 6
    maxPerMonth: Number       // admin-set e.g. 12 or 24
  },
  weeklySchedule: [String],   // ['Mon', 'Wed', 'Fri']
  company: ObjectId,
  status: 'active' | 'on_hold' | 'discharged',
  qrCode: String,
  branch_id: ObjectId         // reserved for multi-branch (NFR-05.3)
}
```

### Company — fully flexible packages
```js
{
  name: String,
  contactPerson: String,
  contracts: [{
    packageSize:      Number,  // any admin-defined value
    pricePerSession:  Number,  // EGP
    createdAt:        Date
  }]
}
```

### DoctorVisitNote — external instructions
```js
{
  patient:         ObjectId,
  visitDate:       Date,
  doctorType:      'orthopedic' | 'personal_physician' | 'other',
  doctorName:      String,
  instructions:    String,
  acknowledged:    Boolean,
  acknowledgedBy:  ObjectId,
  acknowledgedAt:  Date
}
```

### User — phone-based auth
```js
{
  name:         String,
  phone:        String,        // 010/011/012/015 + 8 digits
  passwordHash: String,        // bcrypt 10 rounds
  role:         'admin' | 'physio' | 'patient',
  patient:      ObjectId,      // populated for role=patient
  failedAttempts: Number,
  lockedUntil:  Date,
  isActive:     Boolean
}
```

---

## 7. Design Patterns Summary

| Pattern | Location | Benefit |
|---|---|---|
| MVC | Routes → Controller → Service → Model | Clean separation (NFR-06.1) |
| Service Layer | All `*Service.js` files | Controllers stay thin |
| Singleton | `db.js`, `eventBus.js` | One connection / one bus app-wide |
| Observer | `EventBus` → `alertHandler` → Socket.IO | Decoupled real-time alerts |
| Strategy | `AttendanceService.checkIn(method)` | QR and Manual share one entry point |
| Middleware Chain | `app.js` security stack | Composable, ordered security layers |
| Factory | `tests/factories/*.js` | Consistent, readable test data |
| Component Composition | React Atoms → Molecules → Organisms | Reusable, maintainable UI |

---

## 8. Non-Functional Targets

| NFR | Target | How |
|---|---|---|
| QR check-in speed | ≤ 1.5s | Indexed `phone` + `qrCode` fields; lean attendance write |
| Dashboard load | ≤ 2s | DashboardService pre-aggregates; Redis cache (future) |
| Uptime | ≥ 99% (8AM–8PM Cairo) | Render auto-restart + health check monitoring |
| Security | OWASP-compliant | Helmet, sanitize, rate limiter, bcrypt, HTTPS |
| Test coverage | ≥ 70% service layer | Jest + Supertest + MongoDB Memory Server |
| Bilingual | Arabic (RTL) + English | react-i18next + dynamic `dir` attribute |
| Scalability | ≥ 5,000 patients | MongoDB Atlas horizontal scaling + `branch_id` reserved |
