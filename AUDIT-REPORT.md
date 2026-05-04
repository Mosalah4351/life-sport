# Life Sport — Full Codebase Audit Report

**Date:** 2026-05-03
**Scope:** Complete review of server (models, services, controllers, routes, middleware, utils, events, jobs, config) and client (pages, components, store, services, hooks, i18n)
**Approach:** Requirement-by-requirement traceability + role-based user journey analysis + security/architecture/code quality review

---

## 1. REQUIREMENT TRACEABILITY (FR-01 through FR-12)

### AUTH (FR-01): Authentication & Authorization — AUTH-01 to AUTH-09

| ID | Requirement | Status | Evidence | Issues |
|----|-------------|--------|----------|--------|
| AUTH-01 | Login with Egyptian phone + password | PARTIAL | `AuthService.login()` works, `phone.js` validates format | `normalizePhone()` returns E.164 format (`+20...`) from libphonenumber but `isValidEgyptianPhone()` regex tests against local format (`010...`) — inconsistency if User stores E.164 but login tries local format |
| AUTH-02 | JWT with role claim, 8h expiry | DONE | `jwt.js`: `JWT_ACCESS_EXPIRY = '8h'`, token includes `userId`, `role`, `phone` | REQUIREMENTS says role `admin/physio/patient` but User model enum includes `receptionist` — JWT can carry `receptionist` role |
| AUTH-03 | Refresh token rotation | DONE | `AuthService.refreshAccessToken()` rotates refresh token, old one deleted | Correct implementation |
| AUTH-04 | Account lockout after 5 failures | DONE | `AuthService.login()` checks `loginAttempts`, locks for 15 min | Works correctly |
| AUTH-05 | Role-specific dashboard redirect | DONE | `LoginPage.jsx` dispatches `loginSuccess` then navigates by role | Navigation works for admin/physio/patient, but NO route for receptionist role |
| AUTH-06 | Admin creates staff accounts | PARTIAL | `AdminService.createStaff()` only allows `admin` or `physio` roles | **CRITICAL: No way to create `receptionist` accounts** despite the role existing in User schema and route guards |
| AUTH-07 | Patient phone + initial password at registration | DONE | `PatientService.createPatient()` creates User with `role: 'patient'` | Works, but password is set to `phone` by default — documented but weak |
| AUTH-08 | Admin resets passwords | DONE | `AdminService.resetPassword()` works | Audit log created correctly |
| AUTH-09 | RBAC on every endpoint | PARTIAL | Most routes have `requireRole()` middleware | **CRITICAL: Alerts route (`/api/alerts`) has NO RBAC guard** — any authenticated user can read/acknowledge/resolve all alerts |

### PAT (FR-02): Patient Management — PAT-01 to PAT-12

| ID | Requirement | Status | Evidence | Issues |
|----|-------------|--------|----------|--------|
| PAT-01 | Register patient with full profile | PARTIAL | `PatientRegistrationPage.jsx` has form, `PatientService.createPatient()` saves | Missing fields: `address`, `age`, `job` are not in Patient schema or registration form. Only `name`, `phone`, `nationalId`, `dateOfBirth`, `gender`, `referringDoctor`, `injuryDescription` exist |
| PAT-02 | Unique printable QR code | MISSING | No QR code generation anywhere in server or client | **CRITICAL: Entire QR code generation feature is missing.** Patient model has no `qrCode` field. No `qrcode` library usage |
| PAT-03 | Link patient to company contract | PARTIAL | Registration form has company/contract dropdowns | Company is stored on Patient but **contract ID is NOT stored** — `Patient.company` is just a Company ref, not a Contract ref. Cannot determine which contract's pricing applies |
| PAT-04 | Custom session limits (max/day, max/week, max/month) | PARTIAL | `Patient.sessionLimits` exists with `daily`, `weekly`, `monthly` fields | `CheckinService` checks limits but defaults are all 999 — effectively unlimited. No UI to set limits in PatientProfilePage |
| PAT-05 | Weekly schedule for absence tracking | MISSING | Patient model has `schedule` array but it's `type: [String]` with no enum/validation | **No UI to set schedule.** No validation that values are valid day names. AbsenceService relies on this |
| PAT-06 | Duplicate phone warning with override | DONE | `PatientService.checkDuplicatePhone()` + `createPatientForce()` exist | Works with confirmation dialog |
| PAT-07 | Self-pay pricing per patient | MISSING | No `selfPayPrice` or `pricePerSession` field on Patient model | **Feature not implemented at all** |
| PAT-08 | Add sessions to balance (add/reset) | DONE | `PatientController.updateBalance()` with `mode: 'add'/'reset'` | Works correctly via PatientProfilePage |
| PAT-09 | Low balance alert (≤2 sessions) | DONE | `CheckinService.checkIn()` emits `checkin:completed` → `alertHandler` creates alert | Only triggers on check-in, not proactively when balance decreases via other means |
| PAT-10 | Change patient status | DONE | `PatientController.updateStatus()` + UI on PatientProfilePage | Works for active/on_hold/discharged |
| PAT-11 | Warn on on_hold check-in | DONE | `CheckinService.checkIn()` returns `status: 'warn'` with reason `on_hold` | Correct — allows with warning |
| PAT-12 | Alert at zero balance | DONE | `CheckinService` returns `blocked` at zero balance + alert | Works but only at check-in time |

### CHK (FR-03): Attendance & Check-in — CHK-01 to CHK-10

| ID | Requirement | Status | Evidence | Issues |
|----|-------------|--------|----------|--------|
| CHK-01 | QR scan check-in | PARTIAL | `Scanner.jsx` uses `html5-qrcode`, `CheckinPage.jsx` processes scan | **QR code is never generated** (PAT-02), so there's nothing to scan. Scanner works but no QR exists to test |
| CHK-02 | Validate session limits | PARTIAL | `CheckinService` checks `sessionLimits.daily/weekly/monthly` | Logic exists but limits are defaulted to 999, and no UI to set them |
| CHK-03 | Atomic balance decrement | DONE | `CheckinService` uses `findOneAndUpdate` with `$inc: { sessionBalance: -1 }` | Correct atomic operation |
| CHK-04 | Attendance with timestamp + method | DONE | `Attendance` model records `method`, `checkedInAt`, `checkedInBy` | Works correctly |
| CHK-05 | Block at zero/limit, notify admin | DONE | Returns `blocked` status + creates alert | Works correctly |
| CHK-06 | Search by name/phone, manual check-in | DONE | `ManualSearch.jsx` with debounced search + `patientService.list()` | Works correctly |
| CHK-07 | Flag manual check-in with admin ID | DONE | `CheckinController` passes `actorId = req.user._id`, saved in `checkedInBy` | Works correctly |
| CHK-08 | Warning when daily limit reached | DONE | Returns `status: 'warn'` with `conditions` array | Override modal requires reason — correct |
| CHK-09 | Offline queue + sync | PARTIAL | `offlineQueue.js` (Dexie/IndexedDB) + `checkinService.js` detects offline | **No automatic sync on reconnect.** `checkinService.js` has `syncOfflineQueue()` but it's never called automatically when connection restores. Queue accumulates forever |
| CHK-10 | EventBus emission on check-in | DONE | `CheckinService` emits `checkin:completed` → `alertHandler` + `socketBridge` | Works correctly |

### BIL (FR-04): Company & Billing — BIL-01 to BIL-05

| ID | Requirement | Status | Evidence | Issues |
|----|-------------|--------|----------|--------|
| BIL-01 | Register company | DONE | `CompanyService.createCompany()` | Works — stores `name`, `contactPerson`, `contactPhone`, `active` |
| BIL-02 | Contracts with package + price | DONE | `CompanyService.createContract()` with `packageSize`, `pricePerSession` | Works correctly |
| BIL-03 | Multiple contracts per company | DONE | `CompanyService.listContractsByCompany()` | Multiple contracts supported |
| BIL-04 | Existing packages retain original price | MISSING | No `purchasedPackages` or `originalPrice` tracking | **CRITICAL: No price locking mechanism.** If a contract's `pricePerSession` changes, all historical sessions reflect the new price. No audit trail of what price was charged at check-in time |
| BIL-05 | Monthly billing summary per company | MISSING | `DashboardService.getAdminDashboardData()` returns company stats but **no monthly billing summary** | **Not implemented.** Dashboard shows basic stats, not per-company billing |

### CLN (FR-06): Clinical Notes — CLN-01 to CLN-04

| ID | Requirement | Status | Evidence | Issues |
|----|-------------|--------|----------|--------|
| CLN-01 | Attach clinical note with severity | DONE | `ClinicalService.addClinicalNote()` with `severity: info/warning/critical` | Works correctly |
| CLN-02 | Popup on physio dashboard at check-in | DONE | `CheckinClinicalModal.jsx` + `ClinicalSessionModal.jsx` display notes | Works — both components show notes during check-in flow |
| CLN-03 | Physio acknowledges popup | DONE | `ClinicalSessionService.acknowledgeClinicalNote()` | Works per-attendance, not globally — note reappears next check-in if not deactivated |
| CLN-04 | Note stays active until deactivated | DONE | `ClinicalService.deactivateClinicalNote()` | Works correctly — `isActive` flag on note |

### DOC (FR-08): Doctor Visit Notes — DOC-01 to DOC-05

| ID | Requirement | Status | Evidence | Issues |
|----|-------------|--------|----------|--------|
| DOC-01 | Record doctor visit note | DONE | `ClinicalService.addDoctorVisitNote()` | Works — stores `visitDate`, `doctorType`, `body`, `instructions` |
| DOC-02 | Unread banner at next check-in | DONE | `ClinicalSessionModal.jsx` shows doctor notes with unread badge | Works correctly |
| DOC-03 | Must acknowledge before proceeding | DONE | `ClinicalSessionModal.jsx`: "Proceed" button disabled until all doctor notes acknowledged | Works correctly — gate enforced |
| DOC-04 | Persists as unread across check-ins | DONE | `acknowledged` flag on `DoctorVisitNote` subdocument persists | Works correctly |
| DOC-05 | Separate labeled sections | DONE | `ClinicalSessionModal.jsx` has distinct "Clinical Notes" and "Doctor Visit Notes" sections | Works correctly |

### TRT (FR-09): Treatment Program — TRT-01 to TRT-03

| ID | Requirement | Status | Evidence | Issues |
|----|-------------|--------|----------|--------|
| TRT-01 | Assign treatment modalities | PARTIAL | `ClinicalService.updateTreatmentProgram()` saves program | **No enum validation** — modalities are free-text strings, not restricted to MAGN/TENS/LASER/IR/MASSAGE/US |
| TRT-02 | Duration + active/inactive toggle | DONE | Each program item has `durationMinutes` and `isActive` | Works correctly |
| TRT-03 | Display on physio dashboard at check-in | DONE | `ClinicalSessionModal.jsx` shows treatment program table | Works correctly |

### ABS (FR-10): Absence Detection — ABS-01 to ABS-06

| ID | Requirement | Status | Evidence | Issues |
|----|-------------|--------|----------|--------|
| ABS-01 | Daily cron job (Africa/Cairo) | DONE | `absenceDetection.js` uses `node-cron` with `Africa/Cairo` timezone | Runs at 8PM daily — correct |
| ABS-02 | Alert at 2 consecutive misses | PARTIAL | `AbsenceService.detectAbsences()` checks consecutive misses | **Only checks patients with `status: 'active'`** — patients with empty schedule are skipped (correct) but patients with schedule set but no attendance are not detected if schedule is not validated |
| ABS-03 | SMS via Twilio on absence | PARTIAL | `SmsService.sendSms()` exists with `SMS_ENABLED` flag | **Mock mode by default.** Real Twilio only works if `SMS_ENABLED=true` + `TWILIO_*` env vars set. No verification this works end-to-end |
| ABS-04 | Mark alert as Contacted/On Hold | DONE | `AlertController.resolveAlert()` accepts `action: 'contacted'/'on_hold'` | Works correctly |
| ABS-05 | Excused absence doesn't count | MISSING | No "Excused Absence" status or mechanism | **Not implemented.** No way to mark an absence as excused |
| ABS-06 | Suppress for on_hold/discharged | PARTIAL | `AbsenceService` only queries `status: 'active'` | **Patients on hold are skipped** (correct), but the detection might still run for patients who were recently changed to on_hold — edge case |

### RTL (FR-11): Real-Time Alerts — RTL-01 to RTL-03

| ID | Requirement | Status | Evidence | Issues |
|----|-------------|--------|----------|--------|
| RTL-01 | Push clinical/doctor notes to physio via Socket.IO | DONE | `socketBridge.js` emits to `room:physio` | Works correctly |
| RTL-02 | Push absence/low-balance to admin via Socket.IO | DONE | `socketBridge.js` emits to `room:admin` | Works correctly |
| RTL-03 | EventBus decouples services from Socket.IO | DONE | `eventBus.js` (EventEmitter) → `socketBridge.js` | Services never import socket code — correct architecture |

### DASH (FR-11): Admin Dashboard — DASH-01 to DASH-05

| ID | Requirement | Status | Evidence | Issues |
|----|-------------|--------|----------|--------|
| DASH-01 | Today's checked-in patients | DONE | `DashboardService.getAdminDashboardData()` returns `todayCheckins` | Works correctly |
| DASH-02 | All active alerts | PARTIAL | Dashboard shows alerts from RTK Query | Alerts shown but limited to what's returned by API — no pagination, no filtering |
| DASH-03 | Patients with zero balance | DONE | Returns `zeroBalancePatients` | Works correctly |
| DASH-04 | Monthly billing per company | MISSING | Not in `DashboardService` response | **Not implemented** (same as BIL-05) |
| DASH-05 | Single page, no sub-navigation | DONE | `AdminDashboard.jsx` is a single page | Works — all sections on one page |

### PRTL (FR-12): Patient Portal — PRTL-01 to PRTL-07

| ID | Requirement | Status | Evidence | Issues |
|----|-------------|--------|----------|--------|
| PRTL-01 | Patient login with phone + password | DONE | Auth works for `patient` role | Works correctly |
| PRTL-02 | Remaining session balance | DONE | `PatientPortalService.getPortalData()` returns `sessionBalance` | Works correctly |
| PRTL-03 | Full attendance history | DONE | Returns `attendanceHistory` with dates and method | Works correctly |
| PRTL-04 | Current treatment program | DONE | Returns `treatmentProgram` | Works correctly |
| PRTL-05 | Doctor visit notes | PARTIAL | Returns `activeClinicalNotes` and `unreadDoctorVisits` | **Exposes clinical notes to patients** — REQUIREMENTS says "read-only dashboard" but doesn't specify clinical notes should be visible to patients. Potential privacy issue |
| PRTL-06 | Only own data | PARTIAL | `PatientPortalService.getPortalData()` queries by `req.user.phone` | **CRITICAL: Queries by phone number, not by user ID.** If a patient's phone number changes and is reassigned, the new patient could see the old patient's data |
| PRTL-07 | Block deactivated accounts | MISSING | No check for patient status in portal service or route | **Not implemented.** Discharged/on_hold patients can still log in and see portal |

---

## 2. ROLE-BASED USER JOURNEY ANALYSIS

### ADMIN Journey

**What they CAN do:**
- Login ✓
- View admin dashboard ✓
- Register patients ✓
- Update patient info/balance/status ✓
- Check in patients (QR + manual) ✓
- Override check-in limits ✓
- Manage companies and contracts ✓
- Create staff accounts (admin/physio only) ⚠️
- Reset passwords ✓
- View audit logs ✓
- Add/deactivate clinical notes ✓
- Add doctor visit notes ✓
- Update treatment programs ✓
- Resolve alerts ✓
- Switch language ✓

**What they CANNOT do (but should):**
- Create receptionist accounts — `AdminService.createStaff()` rejects `receptionist` role
- View monthly billing summary per company — not implemented
- Set patient weekly schedule — no UI
- Set custom session limits — no UI (defaults to 999)
- Set self-pay pricing — not implemented
- Generate/print patient QR codes — not implemented
- Mark absences as "excused" — not implemented
- Delete patients or companies — no DELETE endpoints
- Edit company details after creation — `updateCompany` exists but no UI for it
- Search/filter audit logs — only pagination, no filters

### RECEPTIONIST Journey

**What they SHOULD be able to do (based on REQUIREMENTS):**
- Check in patients (QR + manual) — primary job
- Search patients
- View today's attendance
- Register patients (or at minimum, assist registration)
- View basic patient info for check-in

**What they ACTUALLY can do:**
- **NOTHING** — they cannot log in because `AdminService.createStaff()` doesn't allow creating receptionist accounts
- Even if a receptionist account were manually created in the DB, the route guards allow `receptionist` on patient and check-in routes, but:
  - Dashboard route is admin-only — receptionists can't see today's check-ins
  - No dedicated receptionist dashboard or view
  - Clinical notes route requires `admin` or `physio` — receptionists can't add/view notes
  - Company routes require `admin` — receptionists can't manage companies
  - Admin routes require `admin` — receptionists can't create staff or view audit logs

**Verdict: Receptionist role is completely non-functional. No UI, no way to create accounts, no dashboard.**

### PHYSIOTHERAPIST Journey

**What they CAN do:**
- Login ✓
- View physio dashboard ✓
- See clinical notes/doctor notes on check-in ✓
- Acknowledge clinical notes ✓
- Acknowledge doctor visit notes ✓
- View treatment programs ✓
- Add clinical notes ✓
- Add doctor visit notes ✓
- Update treatment programs ✓
- Receive real-time alerts ✓

**What they CANNOT do (but might need):**
- Check in patients — route allows `admin` and `receptionist` only, NOT `physio`
  - **This is a significant gap:** In many clinics, physios check patients in themselves
  - The check-in page is only accessible to admin/receptionist roles
- View patient list — route allows `admin` and `receptionist` only
  - Physios can only see patients who appear on their dashboard
- View patient profile/history — route is admin/receptionist guarded
  - Physios need to see patient history to provide treatment
- Deactivate clinical notes — route allows `admin` and `physio` ✓ (this works)

### PATIENT Journey

**What they CAN do:**
- Login ✓
- View session balance ✓
- View attendance history ✓
- View treatment program ✓
- View doctor visit notes ✓ (possibly shouldn't)
- Switch language ✓

**What they CANNOT do:**
- Cannot update own profile — read-only is correct per requirements
- Cannot see clinical notes (but current code exposes `activeClinicalNotes`) ⚠️
- No way to see referring doctor or injury info — not in portal data
- No way to contact the center through the portal
- **If account is deactivated (discharged/on_hold), they can still log in** — PRTL-07 missing
- **No portal route guard** — any authenticated user can navigate to `/portal` and see patient data

---

## 3. SECURITY ISSUES

### CRITICAL

| # | Issue | Location | Impact |
|---|-------|----------|--------|
| SEC-01 | **Alerts route has NO RBAC** | `server/src/routes/alerts.js` — no `requireRole()` middleware | Any authenticated user (including patients) can read all alerts, acknowledge them, or resolve them. Patient could dismiss absence alerts |
| SEC-02 | **Patient portal queries by phone, not user ID** | `server/src/services/PatientPortalService.js:8` — `Patient.findOne({ phone })` | If a phone number is reassigned to a new patient, the new patient sees the old patient's data |
| SEC-03 | **No patient portal route guard** | `client/src/App.jsx` — `/portal` route has no role check | Admin or physio can navigate to `/portal` and see whatever patient data matches their phone number |
| SEC-04 | **JWT_SECRET fallback to hardcoded value** | `server/src/utils/jwt.js:3` — `process.env.JWT_SECRET \|\| 'your-secret-key-change-in-production'` | If `JWT_SECRET` env var is missing, anyone can forge tokens |
| SEC-05 | **User object stored in localStorage** | `client/src/store/slices/authSlice.js` — `localStorage.setItem('user', ...)` | XSS attack can read user data including role. Role stored client-side can be tampered with (though server validates on each request) |
| SEC-06 | **Socket.IO JWT uses `process.env.JWT_SECRET` directly** | `server/index.js:46` — `jwt.verify(token, process.env.JWT_SECRET)` | If env var is missing, verification fails (safe), but no graceful error handling |

### HIGH

| # | Issue | Location | Impact |
|---|-------|----------|--------|
| SEC-07 | **No rate limiting on patient portal or check-in endpoints** | `server/src/middleware/rateLimit.js` — only applies to `/api/auth/login` | Brute force or spam attacks on check-in, patient search, portal endpoints |
| SEC-08 | **`express-mongo-sanitize` not applied to query params** | `server/src/app.js` — `expressMongoSanitize()` only sanitizes `req.body` by default | NoSQL injection via query parameters (`$where`, `$gt`) is not prevented |
| SEC-09 | **Refresh token cookie `sameSite: 'lax'`** | `server/src/controllers/auth.controller.js:45` | Allows CSRF for GET requests. Should be `'strict'` for API cookies |
| SEC-10 | **No CORS origin validation in production** | `server/index.js:25` — `process.env.FRONTEND_URL` could be `*` or undefined | If `FRONTEND_URL` is not set, `filter(Boolean)` removes it but localhost entries remain |
| SEC-11 | **`console.log` statements leak user data** | `server/src/controllers/CheckinController.js:11-12` — logs `req.body` and `req.user` | Sensitive data (patientId, user info) written to server logs in production |

### MEDIUM

| # | Issue | Location | Impact |
|---|-------|----------|--------|
| SEC-12 | **No HTTPS enforcement** | No `express-enforces-ssl` or redirect middleware | HTTP requests accepted in production |
| SEC-13 | **Patient default password is phone number** | `server/src/services/PatientService.js` — `password: phone` | Weak default credentials; patients may never change them |
| SEC-14 | **No password complexity validation** | `server/src/services/AdminService.createStaff()` — no password rules | Staff accounts can have 1-character passwords |
| SEC-15 | **Socket.IO connection allows any role into any room** | `server/index.js:59` — joins `room:${role}` without validating role value | Malicious client could join `room:admin` by setting role in handshake |
| SEC-16 | **Audit log only tracks staff actions, not patient portal access** | No AuditLog entries for patient portal reads | Cannot track which patients accessed their data and when |

---

## 4. DATA INTEGRITY ISSUES

| # | Issue | Location | Impact |
|---|-------|----------|--------|
| DATA-01 | **In-memory `Set` for check-in race condition prevention** | `server/src/services/CheckinService.js` — `const recentChecks = new Set()` | Lost on server restart. If multiple instances run (Render scaling), each has its own Set — no coordination |
| DATA-02 | **Contract not linked to patient at check-in** | Patient stores `company` ref but not `contract` ref | When checking in a company patient, system doesn't know which contract's pricing applies. Cannot calculate billing |
| DATA-03 | **No attendance record for "blocked" check-ins** | `CheckinService` returns `blocked` without creating Attendance | No audit trail of failed check-in attempts. Admin cannot see how many times a zero-balance patient tried to check in |
| DATA-04 | **`AbsenceService` only queries `status: 'active'`** | `server/src/services/AbsenceService.js` | Patients recently changed to `on_hold` might still have pending absence alerts that should be resolved |
| DATA-05 | **No cascading logic for company/contract deletion** | No DELETE endpoints exist, but if implemented, patient refs would dangle | If a company is deactivated, patients linked to it still reference the company |
| DATA-06 | **Session balance can go negative** | `$inc: { sessionBalance: -1 }` with only pre-check for `<= 0` | Race condition: two simultaneous check-ins could both pass the `> 0` check before either decrements |
| DATA-07 | **`Patient.schedule` has no enum validation** | `server/src/models/Patient.js` — `schedule: [{ type: String }]` | Any string accepted — "xyz" would be stored. AbsenceService wouldn't match it to any day |
| DATA-08 | **No index on Patient.phone for portal lookup** | `PatientPortalService` queries `Patient.findOne({ phone })` | Without an index, this is a collection scan. At scale (5,000+ patients), this degrades |

---

## 5. ARCHITECTURE VIOLATIONS (NFR-06.1: MVC + Service Layer)

| # | Violation | Location | Details |
|---|-----------|----------|---------|
| ARCH-01 | **Business logic in controllers** | `server/src/controllers/AlertController.js:13-17` — role-based filtering | The controller directly constructs a MongoDB filter based on user role. This should be in `AlertService` |
| ARCH-02 | **Business logic in controllers** | `server/src/controllers/admin.controller.js:4-10` — `requireAuth()` | Redundant auth check in controller when `auth.js` middleware already handles it |
| ARCH-03 | **Business logic in controllers** | `server/src/controllers/PatientController.js:58-60` — balance validation | `updateBalance()` validates `amount` and `mode` in controller instead of service |
| ARCH-04 | **Inconsistent controller patterns** | Mixed `class` vs `exports.function` styles | `CheckinController` is a class, `admin.controller.js` uses exported functions, `AlertController` is a class, `auth.controller.js` uses exported functions |
| ARCH-05 | **Service layer missing for alerts** | `AlertService` only has `find()`, `acknowledge()`, `resolve()` | No business logic — role filtering is done in controller (ARCH-01) |
| ARCH-06 | **Client: ClinicalManagement bypasses Redux** | `client/src/components/patients/ClinicalManagement.jsx` | Calls `clinicalService` directly instead of dispatching Redux actions. Inconsistent with check-in flow that uses Redux |
| ARCH-07 | **Client: PatientClinicalTabs bypasses Redux** | `client/src/components/clinical/PatientClinicalTabs.jsx` | Calls `clinicalService` directly instead of using Redux state |
| ARCH-08 | **Client: socketMiddleware generates temp IDs** | `client/src/store/middleware/socketMiddleware.js` | Uses `temp-${Date.now()}` which can collide — should use crypto.randomUUID() or nanoid |

---

## 6. CLIENT-SIDE ISSUES

### State Management

| # | Issue | Location | Impact |
|---|-------|----------|--------|
| CLI-01 | **api.js dispatches raw action type** | `client/src/services/api.js` — `dispatch({ type: 'auth/loginSuccess', payload })` | If `loginSuccess` action creator signature changes, this breaks silently. Should use `authActions.loginSuccess()` |
| CLI-02 | **Socket singleton never reconnects with new token** | `client/src/services/socket.js` — `getSocket(token)` creates socket once | After token refresh, the socket still has the old token. If server disconnects the socket, reconnection fails with expired token |
| CLI-03 | **dashboardApi creates new socket in `setupRealtimeDashboard`** | `client/src/store/api/dashboardApi.js` — calls `getSocket(token)` | May create a second socket connection if singleton was disconnected. Double event listeners |
| CLI-04 | **offlineQueue never auto-syncs** | `client/src/services/checkinService.js` — `syncOfflineQueue()` exists but never called on reconnect | Queued check-ins stay in IndexedDB forever until manually synced |
| CLI-05 | **No cleanup of old offline queue items** | `client/src/services/offlineQueue.js` — Dexie stores items indefinitely | IndexedDB grows without bound. No expiry, no max item limit |
| CLI-06 | **`scanInProgress` ref not cleared on all error paths** | `client/src/pages/checkins/CheckinPage.jsx` | If a check-in fails after scan, the ref may stay `true`, preventing further scans |

### Routing & Navigation

| # | Issue | Location | Impact |
|---|-------|----------|--------|
| CLI-07 | **No role-based route protection** | `client/src/App.jsx` — `ProtectedRoute` only checks `isAuthenticated` | Any authenticated user can access any route. Admin can see physio dashboard, patient can see admin routes |
| CLI-08 | **No route for receptionist** | No receptionist-specific dashboard or redirect | Receptionists have nowhere to go after login |
| CLI-09 | **Patient portal accessible by all roles** | `/portal` route has no role guard | Admin navigating to `/portal` would see patient data (if their phone matches a patient) |

### UI/UX

| # | Issue | Location | Impact |
|---|-------|----------|--------|
| CLI-10 | **PatientClinicalTabs "Add" buttons are non-functional** | `client/src/components/clinical/PatientClinicalTabs.jsx:66,104,147` | Buttons have `onClick` missing — they do nothing when clicked |
| CLI-11 | **No 404/not-found page** | `client/src/App.jsx` | Navigating to an invalid route shows blank page |
| CLI-12 | **CheckinHistoryPage may not filter by date** | Not verified | Need to check if history filtering works |
| CLI-13 | **ConfirmationCard navigates with `patient.id` but API may return `_id`** | `client/src/components/checkins/ConfirmationCard.jsx:54` | Potential ID field mismatch — MongoDB uses `_id`, frontend uses `id` |
| CLI-14 | **No loading skeleton or empty state on dashboard** | `AdminDashboard.jsx`, `PhysioDashboard.jsx` | Data loads with spinner but no skeleton for perceived performance |

### Internationalization

| # | Issue | Location | Impact |
|---|-------|----------|--------|
| CLI-15 | **i18n fallback language is Arabic** | `client/src/i18n/index.js` — `fallbackLng: 'ar'` | If an English key is missing, Arabic displays instead. Developer fallback should be English |
| CLI-16 | **Some components use hardcoded English fallbacks** | `SessionClinicalSummary.jsx`, `PatientClinicalTabs.jsx` — `t('key', 'English fallback')` | Inconsistent — some components rely on JSON files, others have inline fallbacks |
| CLI-17 | **Missing i18n keys for new features** | Various — clinical session modal, override modal | Some keys may fall back to Arabic or show raw key names |
| CLI-18 | **Tailwind `rtl:` variant usage inconsistent** | Some components use `rtl:-left-1` (AlertBadge), others don't handle RTL at all | Mixed RTL handling — some components break in Arabic, some work |

---

## 7. MISSING FEATURES (Complete List)

| Priority | Feature | Requirements Ref | Notes |
|----------|---------|-------------------|-------|
| CRITICAL | QR code generation for patients | PAT-02 | `qrcode` library listed in stack but never used. No `qrCode` field on Patient model |
| CRITICAL | Receptionist role — account creation + dashboard + permissions | AUTH-06, multiple | Role exists in enum but is completely non-functional |
| CRITICAL | Role-based route protection on client | AUTH-09, CLI-07 | Any user can access any page |
| CRITICAL | Patient portal route guard (role check) | PRTL-06, PRTL-07 | No protection on `/portal` |
| HIGH | Set patient weekly schedule UI | PAT-05 | Model field exists, no UI |
| HIGH | Set custom session limits UI | PAT-04 | Model field exists, no UI |
| HIGH | Self-pay pricing per patient | PAT-07 | Not in model at all |
| HIGH | Monthly billing summary per company | BIL-05, DASH-04 | Not implemented on backend or frontend |
| HIGH | Contract price locking | BIL-04 | No price history or original price tracking |
| HIGH | Offline queue auto-sync on reconnect | CHK-09 | Function exists, never triggered |
| HIGH | Block deactivated patient portal access | PRTL-07 | No status check on portal login |
| HIGH | Excused absence mechanism | ABS-05 | Not implemented |
| MEDIUM | Delete/deactivate patients | — | No DELETE endpoint |
| MEDIUM | Company edit UI | — | API exists, no frontend form |
| MEDIUM | Search/filter audit logs | — | Only pagination, no query filters |
| MEDIUM | Password complexity rules | SEC-14 | No validation |
| MEDIUM | 404/not-found page | — | Missing |
| MEDIUM | Notification preferences page | NOTF-01 (future) | Not in current scope but architecture should support |
| LOW | Branch_id field reserved | NFR-SCALE-03 | Field exists but no logic uses it |
| LOW | Unit tests ≥70% service coverage | NFR-MAINT-02 | No test files found (`*.test.js` returned empty) |
| LOW | Postman collection | NFR-MAINT-03 | Not found in repo |

---

## 8. CODE QUALITY ISSUES

| # | Category | Issue | Location |
|---|----------|-------|----------|
| CQ-01 | Error handling | Controllers return different error formats — some use `{ error }`, others `{ status: 'error', message }`, others `{ success: false, error }` | All controllers |
| CQ-02 | Error handling | `CheckinController` returns 400 for all errors including server errors | `CheckinController.js:27` |
| CQ-03 | Error handling | `patientPortalController` infers 404 from `err.message.includes('not found')` — fragile | `patientPortalController.js:12` |
| CQ-04 | Consistency | Mixed CommonJS `require()` and ES module styles | Server uses CJS, client uses ESM — correct, but server should be consistent |
| CQ-05 | Consistency | Controller styles: some use `class` with methods, others use `exports.function` | All controller files |
| CQ-06 | Logging | `console.log`/`console.error` in production code — no structured logging library | All services and controllers |
| CQ-07 | Validation | No input validation library (joi/zod) — manual validation scattered | All services |
| CQ-08 | Validation | Phone validation uses both custom regex AND `libphonenumber-js` — redundant | `phone.js` |
| CQ-09 | Performance | `AbsenceService.detectAbsences()` loads ALL active patients into memory | Could OOM at scale — should paginate or stream |
| CQ-10 | Performance | `AlertService.find()` with no pagination | At scale, returns all matching alerts in one response |
| CQ-11 | Memory | In-memory `Set` in `CheckinService` grows unbounded | No cleanup of old entries — only entries from today are relevant |
| CQ-12 | Type safety | No TypeScript, no JSDoc type annotations on most functions | Entire project |
| CQ-13 | Test coverage | **ZERO test files found** | No `*.test.js` or `*.spec.js` files exist |
| CQ-14 | Dependencies | `libphonenumber-js` imported but functionality overlaps with custom regex | `phone.js` — choose one approach |
| CQ-15 | Magic numbers | `sessionLimits` defaults to 999 everywhere | Should be a named constant |

---

## 9. INFRASTRUCTURE & DEPLOYMENT ISSUES

| # | Issue | Impact |
|---|-------|--------|
| INF-01 | **Graceful shutdown doesn't close Socket.IO or MongoDB** | `server/index.js:93` — only closes HTTP server, not Socket.IO or Mongoose connections. Connections may hang |
| INF-02 | **No health check endpoint** | `server/index.js:81` logs health check URL but no `/health` route is defined in `app.js` |
| INF-03 | **Cron job runs even if MongoDB is disconnected** | No connection check before `AbsenceService.detectAbsences()` runs |
| INF-04 | **No database index definitions** | No compound indexes on frequently queried fields (Patient+company, Attendance+date, etc.) |
| INF-05 | **Socket.IO `connectionStateRecovery` with `skipMiddlewares: true`** | Reconnected sockets skip auth middleware — potential security risk |
| INF-06 | **No process manager** | No PM2 or cluster mode — single process, no auto-restart |
| INF-07 | **No `.env.example` file** | New developers don't know which env vars are required |

---

## 10. PRIORITIZED FIX PLAN

### Phase A: Critical Fixes (Must-do before any demo)

1. **Add RBAC to alerts route** — `requireRole('admin', 'physio')` on all alert endpoints
2. **Fix PatientPortalService to query by user ID** — add `userId` ref to Patient model, query by `_id` not `phone`
3. **Add role-based route guards on client** — extend `ProtectedRoute` to accept `allowedRoles`
4. **Add portal role guard** — only `patient` role can access `/portal`
5. **Remove JWT_SECRET fallback** — crash on startup if env var is missing
6. **Implement receptionist role** — allow in `createStaff()`, create receptionist dashboard, add to route guards
7. **Generate QR codes on patient registration** — add `qrcode` library usage, store data URL on Patient model

### Phase B: High-Priority Feature Gaps

8. **Weekly schedule UI** — add day selector to PatientProfilePage
9. **Session limits UI** — add limit fields to PatientProfilePage
10. **Self-pay pricing** — add `pricePerSession` field to Patient model + UI
11. **Monthly billing summary** — add aggregation endpoint + dashboard section
12. **Contract price locking** — add `priceAtCheckIn` to Attendance model
13. **Auto-sync offline queue on reconnect** — listen to `online` event, call `syncOfflineQueue()`
14. **Block deactivated patient portal** — check `status` in portal route/service
15. **Excused absence** — add `excusedAbsence` field to Attendance or separate mechanism

### Phase C: Security Hardening

16. Rate limiting on all API routes (different limits per endpoint type)
17. `express-mongo-sanitize` with `{ onInvalidData: 'remove' }` for query params too
18. Set `sameSite: 'strict'` on refresh token cookie
19. Add password complexity validation (min 8 chars, mix of types)
20. Remove `console.log` statements leaking user data — use structured logger
21. Socket.IO: validate role claim in room join, don't trust client-sent role

### Phase D: Architecture & Code Quality

22. Standardize controller pattern (pick class OR exports, not both)
23. Move role-based filtering from AlertController to AlertService
24. Move validation from controllers to services
25. Standardize error response format across all controllers
26. Add clinical actions to Redux (don't bypass in ClinicalManagement/PatientClinicalTabs)
27. Fix socket singleton to support token refresh
28. Fix api.js to use action creators instead of raw type strings
29. Add auto-cleanup to CheckinService's in-memory Set
30. Add database indexes on Patient.phone, Attendance.patientId+date, Alert.status

### Phase E: Missing Infrastructure

31. Add `/health` endpoint
32. Fix graceful shutdown to close Socket.IO + Mongoose
33. Add `.env.example` file
34. Add unit tests (start with service layer — CheckinService, AuthService, AbsenceService)
35. Add input validation library (zod or joi)
36. Add 404 page on client
37. Fix i18n fallbackLng to `'en'`
38. Make PatientClinicalTabs "Add" buttons functional
39. Fix offline queue expiry/cleanup

---

## 11. SUMMARY SCORECARD

| Category | Score | Details |
|----------|-------|---------|
| Auth (AUTH) | 7/9 | AUTH-06 incomplete (no receptionist), AUTH-09 incomplete (alerts route) |
| Patient (PAT) | 4/12 | PAT-01 partial, PAT-02 missing, PAT-03 partial, PAT-04 partial, PAT-05 missing, PAT-07 missing |
| Check-in (CHK) | 7/10 | CHK-01 partial (no QR), CHK-09 broken (no auto-sync) |
| Billing (BIL) | 3/5 | BIL-04 missing, BIL-05 missing |
| Clinical Notes (CLN) | 4/4 | Fully implemented |
| Doctor Notes (DOC) | 5/5 | Fully implemented |
| Treatment (TRT) | 2/3 | TRT-01 partial (no enum validation) |
| Absence (ABS) | 4/6 | ABS-05 missing, ABS-03 unverified |
| Real-time (RTL) | 3/3 | Fully implemented |
| Dashboard (DASH) | 3/5 | DASH-04 missing, DASH-02 partial |
| Patient Portal (PRTL) | 4/7 | PRTL-06 partial, PRTL-07 missing |
| Security (SEC) | 2/7 | Only NFR-SEC-01 and NFR-SEC-06 done |
| Tests | 0/1 | Zero test coverage |
| **Overall** | **48/87 (55%)** | **12 requirements fully missing, 10 partially implemented** |

---

*End of audit report. This report contains no implementation fixes — only analysis and recommendations.*
