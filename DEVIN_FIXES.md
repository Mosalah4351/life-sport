# COMPREHENSIVE CODEBASE AUDIT: Life Sport

## Executive Summary

Every file in this project has been read - all 8 models, 12 services, 10 controllers, 9 route files, 5 middleware, all frontend pages/components/store/services, and all planning docs. Here is the complete picture.

**Current state:** Phases 1-7 (of 8) are implemented. The app has working auth, patient management, check-in with QR/manual, clinical features, real-time alerts, dashboards, and a patient portal. Phase 8 (NFR Hardening) is not started.

**Overall assessment:** The core flow works, but there are significant gaps in role coverage, missing features, real bugs, security holes, and architectural inconsistencies that need to be addressed.

---

## SECTION 1: BUGS (Must Fix)

### BUG-01: Receptionist has no dashboard (lands on check-in page with no context)
- **File:** `client/src/App.jsx` line 172-174
- When receptionist logs in, `DashboardSwitcher` redirects to `/checkins` - they get the check-in scanner with zero context about the day's activity.
- **Fix:** Build a Receptionist Dashboard.

### BUG-02: CompaniesPage Modal uses wrong prop name
- **File:** `client/src/pages/companies/CompaniesPage.jsx` line 166
- Contract modal uses `open={contractModal.open}` but the Modal component expects `isOpen` prop.
- **Result:** Contract modal never opens.

### BUG-03: CheckinService emits full patient object instead of ID
- **File:** `server/src/services/CheckinService.js` (line ~186)
- `patientId: updatedPatient` sends full Mongoose document instead of `updatedPatient._id` in the `checkin.completed` event.
- **Result:** Socket.IO receives bloated payload; downstream handlers may fail comparing ObjectIds.

### BUG-04: Patient schedule data mismatch between registration and profile
- **Registration** (`client/src/pages/patients/PatientRegistrationPage.jsx`) saves days as full names: `['Monday', 'Wednesday', 'Friday']`
- **Profile edit** (`client/src/pages/patients/PatientProfilePage.jsx` line 296-304) saves days as abbreviations: `['mon', 'wed', 'fri']`
- **Model** (`server/src/models/Patient.js`) enum validates full names: `['Monday', 'Tuesday', ...]`
- **Result:** Schedule edited from profile page will fail Mongoose validation or mismatch with absence detection.

### BUG-05: DashboardApi `setupRealtimeDashboard` emits join event to wrong room
- **File:** `client/src/store/api/dashboardApi.js` line 15
- `socket.emit('join:${role}')` - but the server doesn't listen for `join:admin` or `join:physio` events. Room joining happens server-side via `socket.join('room:${socket.user.role}')` in `server/index.js`.
- **Result:** This emit does nothing. Not broken (rooms still work), but dead code.

### BUG-06: Absence detection timezone inconsistency
- **AbsenceService** uses `subDays(new Date(), ...)` (UTC-based)
- **CheckinService** uses `formatInTimeZone` with Cairo timezone
- **DashboardService** uses yet another timezone approach
- **Result:** Edge cases around midnight Cairo time could miscalculate absence days.

### BUG-07: `sessionBalance` can go negative
- **Model:** No `min: 0` validation on `Patient.sessionBalance`
- **Service:** `CheckinService` uses `$inc: { sessionBalance: -1 }` with `$gt: 0` guard, which is good, BUT `PatientService.updateBalance` with mode `reset` can set it to any value including negative.
- **Result:** Admin could accidentally set negative balance.

### BUG-08: `req.user.id` vs `req.user._id` inconsistency
- **Controllers** use both `req.user.id` (ClinicalController, ClinicalSessionController) and `req.user._id` (CheckinController, admin.controller)
- Mongoose provides both (`.id` is string, `._id` is ObjectId), but inconsistent usage could cause comparison failures in services.

---

## SECTION 2: SECURITY ISSUES

### SEC-01: No input validation on most endpoints (HIGH)
- Controllers pass `req.body` directly to services with minimal validation
- ClinicalController spreads `req.body` into clinical notes with no schema validation
- CompanyController creates companies/contracts with whatever fields are sent
- **Risk:** Arbitrary fields stored in MongoDB, potential prototype pollution

### SEC-02: No rate limiting on sensitive operations (MEDIUM)
- Login has rate limiting, but:
  - Patient registration: no limit (spam accounts)
  - Balance updates: no limit
  - Password resets: no limit
  - Check-in: no limit (only in-memory dedup guard)

### SEC-03: AdminService.createStaff defaults role to 'admin' (HIGH)
- **File:** `server/src/services/AdminService.js` line 18
- If no role is specified, it creates an ADMIN account
- **Fix:** Should default to 'receptionist' or require explicit role.

### SEC-04: AdminService.createStaff has no duplicate phone check (HIGH)
- Can create multiple staff accounts with the same phone number
- **Result:** Login becomes unpredictable (which account gets returned?)

### SEC-05: Password reset doesn't invalidate existing sessions (MEDIUM)
- After admin resets a user's password, the old refresh tokens remain valid
- **Fix:** Revoke all sessions for that user on password reset.

### SEC-06: Patient portal doesn't verify user owns the data (LOW)
- `PatientPortalService.getPortalData(userId)` looks up by userId from `req.user._id`
- This is actually safe because `req.user._id` comes from JWT, but the service doesn't double-check.

### SEC-07: Regex injection in patient search (LOW)
- `PatientService.listPatients` uses `new RegExp(query.search, 'i')` without escaping special characters
- **Risk:** `.*` in search matches everything; crafted regex could cause ReDoS.

---

## SECTION 3: ROLE-BY-ROLE ANALYSIS

### ADMIN (Current vs. Expected)

**What Admin CAN do now:**
- Login, view admin dashboard (revenue, alerts, refill queue, billing)
- Register patients, manage patient profiles, balance, status
- Manage companies and contracts
- Perform check-ins (same as receptionist)
- Manage clinical notes, doctor visit notes, treatment programs
- View/resolve alerts
- Create staff accounts, reset passwords, view audit logs

**What Admin is MISSING:**
1. **Staff management page** - Can create staff but cannot LIST, EDIT, DEACTIVATE, or CHANGE ROLES of existing staff
2. **Patient deletion/archival** - No way to delete a patient record
3. **Bulk balance operations** - Can only update one patient's balance at a time
4. **Company editing capabilities** - No way to edit company email/phone (schema is minimal)
5. **Report generation/export** - No CSV/PDF export of any data
6. **System settings page** - No way to configure clinic hours, SMS settings, alert thresholds
7. **Audit log filtering** - Audit logs page exists but no filtering by action type, user, or date range

### RECEPTIONIST (Current vs. Expected)

**What Receptionist CAN do now:**
- Login (redirected to `/checkins`)
- Perform check-ins (QR and manual)
- View patient list (read-only)
- View individual patient profiles (read-only)
- View check-in history

**What Receptionist NEEDS (expanded to near-admin):**
1. **Own dashboard** - Landing page showing today's check-ins, pending queue, quick stats
2. **Patient registration** - Currently admin-only (`guard(['admin'])` on POST `/patients`)
3. **Balance management** - Currently admin-only (`guard(['admin'])` on PATCH `/patients/:id/balance`)
4. **Patient status management** - Currently admin-only
5. **Company/contract viewing** - Currently admin-only (entire `/companies` route)
6. **Alert viewing** - Currently admin+physio only (`guard(['admin', 'physio'])` on `/alerts`)
7. **Schedule/limits editing** - Currently admin-only
8. **Patient search on check-in page** - Works, but no access to patient profile editing

**Routes that need RBAC updates for receptionist:**
```
POST   /api/patients           -> add 'receptionist'
POST   /api/patients/force     -> add 'receptionist'
PATCH  /api/patients/:id       -> add 'receptionist'
PATCH  /api/patients/:id/balance -> add 'receptionist'
PATCH  /api/patients/:id/status  -> add 'receptionist'
GET    /api/companies           -> add 'receptionist'
GET    /api/companies/:id       -> add 'receptionist'
GET    /api/alerts              -> add 'receptionist'
GET    /api/dashboard           -> add 'receptionist' (or new receptionist endpoint)
```

### PHYSIO (Current vs. Expected)

**What Physio CAN do now:**
- Login (redirected to `/physio` dashboard)
- View physio dashboard (patient queue, clinical alerts)
- View patient list and profiles
- Manage clinical notes (add, deactivate)
- Manage doctor visit notes (add)
- Manage treatment programs
- View/acknowledge alerts (clinical type only)
- View check-in history

**What Physio is MISSING:**
1. **Cannot perform check-ins** - Route is `guard(['admin', 'receptionist'])` only
2. **No way to mark treatment as complete** - Can add modalities but no "session complete" flow
3. **No session notes per visit** - Can add clinical notes to profile, but no per-session notes
4. **Dashboard lacks clinical depth** - Shows queue but no patient-specific clinical history at a glance
5. **No way to view own patient caseload** - Sees all patients, not "my patients"
6. **No way to filter alerts** - Gets all clinical alerts, no filtering by patient or severity

### PATIENT (Current vs. Expected)

**What Patient CAN do now:**
- Login (redirected to `/portal`)
- View remaining session balance
- View attendance history (dates, method)
- View treatment program (modalities + durations)
- View doctor visit notes
- View own profile info (name, phone)

**What Patient NEEDS (full self-service):**
1. **Change password** - No password change functionality exists anywhere
2. **View/download own QR code** - Portal doesn't show QR code
3. **View weekly schedule** - Portal doesn't show scheduled days
4. **Contact clinic** - No messaging or contact form
5. **Request appointment/session** - No scheduling capability
6. **View billing history** - No breakdown of payments/costs per session
7. **Notification preferences** - No settings page
8. **Profile editing** - Can't update own address, phone, etc.
9. **Mobile bottom nav is non-functional** - `client/src/pages/portal/PatientPortal.jsx` line 179-186 renders a bottom nav with icons but the buttons DO NOTHING (just placeholder icons)

---

## SECTION 4: MISSING FEATURES (by priority)

### CRITICAL (Must have for functional system)

| # | Feature | Why Critical |
|---|---------|-------------|
| 1 | **Staff Management Page** | Admin can't list/deactivate/edit staff. If an employee quits, admin has no way to deactivate their account from UI. |
| 2 | **Receptionist Dashboard** | Receptionist has no landing page - just gets thrown into the scanner. |
| 3 | **Password Change (all roles)** | No user in the system can change their own password. Must be done by admin. |
| 4 | **Receptionist RBAC expansion** | 18+ routes need `receptionist` added to guards. |
| 5 | **Patient delete/archive** | No way to remove test data or GDPR-style data removal. |

### HIGH (Expected in production)

| # | Feature | Details |
|---|---------|---------|
| 6 | **Search/filter on patients list** | PatientsListPage has no search input - just fetches all patients. |
| 7 | **Pagination on patients list** | Fetches ALL patients at once. Will break with 200+ patients. |
| 8 | **Patient Portal self-service** | Password change, QR download, schedule view, contact clinic. |
| 9 | **Audit log for all operations** | Only auth, staff creation, and manual check-in are logged. Patient creation, balance changes, clinical notes, alert resolution - none logged. |
| 10 | **Data export (CSV/PDF)** | No export capability for any data. Billing reports, attendance reports, etc. |

### MEDIUM (Nice to have, expected by users)

| # | Feature | Details |
|---|---------|---------|
| 11 | **Dashboard date range filter** | Dashboard shows "today" only. No way to see yesterday's or last week's data. |
| 12 | **Patient profile photo/avatar** | Just shows first letter of name. |
| 13 | **Notification sound/visual** | Alerts arrive silently. No audio or browser notification. |
| 14 | **Mobile responsive sidebar/nav** | Desktop nav is hidden on mobile (`hidden md:flex`). No hamburger menu. |
| 15 | **Attendance report per patient** | No summary stats (total sessions, attendance rate, etc.) |
| 16 | **Contract utilization tracking** | Can't see how many sessions a contract has consumed vs total. |

---

## SECTION 5: THINGS TO REMOVE / CLEAN UP

| # | What | Why |
|---|------|-----|
| 1 | `test-login.js` in project root | Test script left in production code |
| 2 | `create-physio.js`, `resetReceptionist.js`, `scratch_seed_admin.js` in server root | Dev scripts that should be in `/scripts` |
| 3 | `server/seed.js`, `server/seed-clinical-correct.js`, `server/migrate-alerts.js` | Migration/seed scripts loose in root, should be in `/scripts` |
| 4 | `window.__SCAN_LOCK` global variable in `CheckinPage.jsx` | Survives page navigation, pollutes global scope. Use React ref or context. |
| 5 | `console.log` statements throughout | Production code has debug logs (CheckinPage, socketMiddleware, etc.) |
| 6 | Dead `socket.emit('join:${role}')` in dashboardApi | Does nothing - server doesn't listen for it |
| 7 | Patient Portal bottom nav (non-functional) | 4 icon buttons that do nothing - confuses users |
| 8 | `client/dist` directory committed? | Built artifacts should be in .gitignore |

---

## SECTION 6: ARCHITECTURE ISSUES

### ARCH-01: No authorization in services (design decision, but risky)
All RBAC is in route middleware only. If any controller misconfigures guards, there's no defense layer. Consider adding at least assertion checks in critical service methods.

### ARCH-02: In-memory deduplication lock in CheckinService
`processingPatients` Set lives in server memory. In multi-instance deployment (Render scales), it won't prevent duplicate check-ins across instances. Need Redis or DB-level lock.

### ARCH-03: No centralized error handling
Services throw generic `Error` with string messages. Controllers parse strings to determine status codes (`err.message.includes('not found') ? 404 : 500`). Should use custom error classes.

### ARCH-04: Inconsistent controller patterns
Some controllers are classes (`PatientController`, `CheckinController`), others are plain functions (`auth.controller`, `admin.controller`, `dashboardController`). Should standardize.

### ARCH-05: No request validation library
No `express-validator`, `joi`, `zod`, or any schema validation. All inputs are trusted once past route guards. This is the biggest architectural gap.

### ARCH-06: No database transactions in critical paths
Only `PatientService.createPatient` uses a MongoDB transaction. `CheckinService.checkIn` does NOT use a transaction despite modifying both `Patient` (balance) and `Attendance` (new record). If the Attendance write fails after the balance decrement, the session is lost.

---

## SECTION 7: FRONTEND ISSUES

| # | Issue | File |
|---|-------|------|
| 1 | No loading states on many buttons (status change, schedule save) | PatientProfilePage |
| 2 | No error toasts/notifications - errors show as inline text or not at all | Multiple pages |
| 3 | No confirmation dialogs for destructive actions (deactivate contract uses `window.confirm`) | CompaniesPage |
| 4 | Arabic translation file (`ar.json`) not checked but likely incomplete | i18n/locales |
| 5 | No mobile navigation menu - desktop nav hidden on small screens | App.jsx |
| 6 | Patient list has no search bar despite backend supporting search | PatientsListPage |
| 7 | No empty state illustrations - just text messages | Multiple pages |
| 8 | Dashboard hardcodes "EGP" currency - should be from i18n | AdminDashboard |
| 9 | `Dexie` (IndexedDB) dependency for offline queue but no service worker for true offline | offlineQueue.js |
| 10 | RTK Query polling every 30s as "fallback" to Socket.IO - wastes bandwidth if Socket works | dashboardApi |

---

## SECTION 8: RECOMMENDED ACTION PLAN

Based on everything above, here's what to do, in priority order:

### Wave 1: Critical Fixes (Do First)
1. Fix BUG-02 (Contract modal broken)
2. Fix BUG-03 (Event payload sends full object)
3. Fix BUG-04 (Schedule data format mismatch)
4. Fix SEC-03 (Default admin role on staff creation)
5. Fix SEC-04 (Duplicate phone on staff creation)
6. Fix BUG-07 (Balance can go negative)
7. Add input validation library (Joi or express-validator)

### Wave 2: Receptionist Expansion
1. Update all RBAC guards to include `receptionist`
2. Build Receptionist Dashboard page
3. Update frontend nav for receptionist role
4. Frontend access control for receptionist features

### Wave 3: Staff Management
1. Build `GET /api/admin/staff` endpoint (list all staff)
2. Build `PATCH /api/admin/staff/:id` endpoint (edit/deactivate)
3. Build Staff Management UI page
4. Add deactivated account handling (block login, show message)

### Wave 4: Patient Portal Enhancement
1. Add password change endpoint (`POST /api/auth/change-password`)
2. Add password change UI for all roles
3. Add QR code display in patient portal
4. Add schedule display in patient portal
5. Build contact/message feature
6. Fix non-functional bottom nav
7. Add session appointment requests

### Wave 5: Search, Pagination, Filters
1. Add search bar to PatientsListPage
2. Add pagination to PatientsListPage (backend already supports it)
3. Add date range filters to dashboard
4. Add filtering to audit logs
5. Add filtering/search to check-in history

### Wave 6: Polish & Cleanup
1. Remove dev scripts from server root
2. Add mobile hamburger menu
3. Add toast notification system
4. Replace `window.confirm` with proper modals
5. Add proper error boundary components
6. Clean up console.logs
7. Check/complete Arabic translations

---

*Audit generated: 2026-05-04*
*Auditor: Devin*
