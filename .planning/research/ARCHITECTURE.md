# Architecture Research

**Domain:** Physical Therapy Clinic Management System (MERN Stack)
**Researched:** 2026-04-27
**Confidence:** HIGH

## Standard Architecture

### System Overview

```
┌──────────────────────────────────────────────────────────────────────────┐
│                    PRESENTATION LAYER (React on Vercel)                  │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌──────────────────┐  │
│  │ Admin      │  │ Physio     │  │ Patient    │  │ Shared           │  │
│  │ Portal     │  │ Dashboard  │  │ Portal     │  │ (Auth, Layout)   │  │
│  └─────┬──────┘  └─────┬──────┘  └─────┬──────┘  └────────┬─────────┘  │
│        │               │               │                   │            │
│  ┌─────┴───────────────┴───────────────┴───────────────────┴─────┐     │
│  │  Redux Store (slices: auth, patients, attendance, alerts,     │     │
│  │               companies, treatment, ui)                       │     │
│  └──────────────────────────┬───────────────────────────────────┘     │
│                             │ Axios HTTP + Socket.IO WS               │
├─────────────────────────────┼─────────────────────────────────────────┤
│                     API LAYER (Express on Render)                      │
│                             │                                          │
│  ┌──────────┐  ┌───────────┴┐  ┌──────────┐  ┌───────────────────┐   │
│  │ Security │→ │ Routes     │→ │ Ctrlrs   │→ │ Services (logic)  │   │
│  │ Middleware│  │ (Express   │  │ (thin    │  │ (BaseService →    │   │
│  │ Chain    │  │  Router)   │  │  adapter) │  │  child classes)   │   │
│  └──────────┘  └────────────┘  └──────────┘  └────────┬──────────┘   │
│                                                       │               │
│  ┌─────────────────────────────────────────────────────┐              │
│  │ Cross-Cutting: EventBus → Socket.IO  |  node-cron   │              │
│  │ (Observer)          (push alerts)    | (absence job) │              │
│  └─────────────────────────────────────────────────────┘              │
├─────────────────────────────────────────────────────────┼──────────────┤
│                    DATA LAYER (MongoDB Atlas)            │              │
│                                                         │              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────┐ │ ┌──────────┐ │
│  │ users    │  │ patients │  │ attend.  │  │ comp.  │ │ │ alerts   │ │
│  └──────────┘  └──────────┘  └──────────┘  └────────┘ │ └──────────┘ │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐             │              │
│  │ clin.    │  │ docVisit  │  │ treat.   │             │              │
│  │ notes    │  │ notes     │  │ programs │             │              │
│  └──────────┘  └──────────┘  └──────────┘             │              │
└────────────────────────────────────────────────────────┼──────────────┘
                       Mongoose ODM ─────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Implementation |
|-----------|----------------|----------------|
| **Security Middleware Chain** | Request sanitization, auth, rate limiting | Express middleware: cors -> helmet -> json -> sanitize -> rateLimiter -> auth -> routes -> errorHandler |
| **Routes** | HTTP endpoint definitions, parameter validation | Express Router per domain (authRoutes, patientRoutes, attendanceRoutes, etc.) |
| **Controllers** | Thin request/response transformation | Extract req params, call service, format response. NO business logic |
| **Services** | ALL business logic | Classes inheriting BaseService. AttendanceService, PatientService, CompanyService, AuthService, etc. |
| **EventBus** | Decoupled inter-service communication | Singleton Observer pattern. Services emit events, subscribers react |
| **Socket.IO Handler** | Real-time push to connected dashboards | EventBus subscriber -> io.to(room).emit(alert). Rooms: `admin`, `physio` |
| **Cron Jobs** | Scheduled background tasks | node-cron with Africa/Cairo tz. AbsenceService daily check |
| **Offline Queue** | Queue check-ins during network outage | Client-side IndexedDB via idb library -> sync on reconnect via dedicated endpoint |
| **Twilio SMS** | Outbound SMS for absence alerts | SmsService interface with TwilioSmsService + LogSmsService implementations |
| **Mongoose Models** | Schema definition, validation, hooks | 8 collections with timestamps, virtuals, pre-save hooks |
| **Redux Slices** | Client-side state per domain | createSlice per feature. createAsyncThunk for API calls |
| **Atomic Design Components** | UI composition hierarchy | Atoms -> Molecules -> Organisms -> Pages. RTL-aware via Tailwind logical props + i18n |

## Recommended Project Structure

```
lifesport2/
├── client/                          # React + Vite frontend
│   ├── public/
│   │   └── locales/                 # i18n translation files
│   │       ├── ar/                  # Arabic (RTL, default)
│   │       │   └── translation.json
│   │       └── en/
│   │           └── translation.json
│   ├── src/
│   │   ├── api/                     # Axios instance + API call functions
│   │   │   ├── axios.js             # Base config with interceptors (JWT, refresh)
│   │   │   ├── authApi.js
│   │   │   ├── patientApi.js
│   │   │   ├── attendanceApi.js
│   │   │   ├── companyApi.js
│   │   │   ├── treatmentApi.js
│   │   │   └── dashboardApi.js
│   │   ├── components/              # Atomic Design hierarchy
│   │   │   ├── atoms/               # Button, Input, Badge, Spinner, Alert
│   │   │   ├── molecules/           # PatientCard, SessionBadge, CheckInForm
│   │   │   ├── organisms/           # Navbar, Sidebar, AlertPanel, PatientTable
│   │   │   └── templates/           # DashboardLayout, AuthLayout, PortalLayout
│   │   ├── hooks/                   # Custom React hooks
│   │   │   ├── useAuth.js
│   │   │   ├── useSocket.js         # Socket.IO connection + event listeners
│   │   │   ├── useOfflineQueue.js   # Offline queue management
│   │   │   └── useI18nDirection.js  # RTL/LTR direction toggle
│   │   ├── i18n/                    # i18next configuration
│   │   │   └── index.js             # init react-i18next, detect language
│   │   ├── pages/                   # Route-level page components
│   │   │   ├── auth/                # Login, Lockout
│   │   │   ├── admin/               # Dashboard, PatientMgmt, CompanyMgmt, Reports
│   │   │   ├── physio/              # PhysioDashboard, PatientCard, CheckIn
│   │   │   ├── patient/             # Portal (read-only): Balance, History, Treatment
│   │   │   └── shared/              # NotFound, ServerError
│   │   ├── store/                   # Redux Toolkit store
│   │   │   ├── index.js             # configureStore + root reducer
│   │   │   ├── authSlice.js
│   │   │   ├── patientSlice.js
│   │   │   ├── attendanceSlice.js
│   │   │   ├── alertSlice.js
│   │   │   ├── companySlice.js
│   │   │   ├── treatmentSlice.js
│   │   │   └── uiSlice.js           # Sidebar state, modal state, language
│   │   ├── utils/                   # Helpers
│   │   │   ├── offlineQueue.js      # IndexedDB queue for offline check-ins
│   │   │   ├── qrGenerator.js       # QR code generation wrapper
│   │   │   └── validators.js        # Egyptian phone regex, form validators
│   │   ├── App.jsx                  # Router + Provider + Socket + i18n
│   │   └── main.jsx                 # Vite entry point
│   ├── tailwind.config.js
│   └── vite.config.js
│
├── server/                          # Express backend
│   ├── src/
│   │   ├── config/                  # Environment and service configuration
│   │   │   ├── db.js                # Mongoose connection singleton
│   │   │   ├── env.js               # dotenv + validation
│   │   │   └── socket.js            # Socket.IO server instance export
│   │   ├── middleware/              # Express middleware chain
│   │   │   ├── auth.js              # JWT verification + RBAC role check
│   │   │   ├── errorHandler.js      # Centralized error handler (last)
│   │   │   ├── rateLimiter.js       # express-rate-limit config
│   │   │   ├── sanitize.js          # express-mongo-sanitize
│   │   │   └── validation.js        # express-validator or custom
│   │   ├── models/                  # Mongoose schemas (1 file per collection)
│   │   │   ├── User.js
│   │   │   ├── Patient.js
│   │   │   ├── AttendanceRecord.js
│   │   │   ├── Company.js
│   │   │   ├── ClinicalNote.js
│   │   │   ├── DoctorVisitNote.js
│   │   │   ├── TreatmentProgram.js
│   │   │   └── Alert.js
│   │   ├── services/                # Business logic (ALL logic lives here)
│   │   │   ├── BaseService.js       # Abstract parent: common CRUD methods
│   │   │   ├── AuthService.js       # Phone login, JWT, lockout logic
│   │   │   ├── PatientService.js    # Registration, profile, QR generation
│   │   │   ├── AttendanceService.js # Check-in (Strategy: QR vs Manual), balance decrement
│   │   │   ├── CompanyService.js    # Contract management, billing
│   │   │   ├── ClinicalNoteService.js
│   │   │   ├── DoctorVisitNoteService.js
│   │   │   ├── TreatmentService.js  # Treatment program CRUD
│   │   │   ├── AlertService.js      # Low-balance + absence alert management
│   │   │   ├── AbsenceService.js    # Consecutive absence detection + SMS
│   │   │   ├── DashboardService.js  # Aggregation queries for admin dashboard
│   │   │   └── SmsService.js        # Twilio wrapper (interface + 2 implementations)
│   │   ├── controllers/             # Thin: req -> service -> res
│   │   │   ├── authController.js
│   │   │   ├── patientController.js
│   │   │   ├── attendanceController.js
│   │   │   ├── companyController.js
│   │   │   ├── clinicalNoteController.js
│   │   │   ├── doctorVisitNoteController.js
│   │   │   ├── treatmentController.js
│   │   │   ├── alertController.js
│   │   │   └── dashboardController.js
│   │   ├── routes/                  # Express Router definitions
│   │   │   ├── index.js             # Mount all route groups
│   │   │   ├── authRoutes.js
│   │   │   ├── patientRoutes.js
│   │   │   ├── attendanceRoutes.js
│   │   │   ├── companyRoutes.js
│   │   │   ├── clinicalNoteRoutes.js
│   │   │   ├── doctorVisitNoteRoutes.js
│   │   │   ├── treatmentRoutes.js
│   │   │   ├── alertRoutes.js
│   │   │   └── dashboardRoutes.js
│   │   ├── sockets/                 # Socket.IO event handlers
│   │   │   ├── handler.js           # Connection, join rooms, listen
│   │   │   └── events.js            # Event name constants
│   │   ├── jobs/                    # Scheduled tasks
│   │   │   └── absenceChecker.js    # node-cron daily job (Africa/Cairo)
│   │   ├── utils/                   # Shared utilities
│   │   │   ├── eventBus.js          # Singleton Observer pattern
│   │   │   ├── logger.js            # Morgan config wrapper
│   │   │   └── helpers.js           # Date helpers (Cairo tz), formatting
│   │   └── app.js                   # Express app setup + server start
│   └── package.json
│
├── tests/                           # Test structure
│   ├── factories/                   # Factory pattern for test data
│   │   ├── userFactory.js
│   │   ├── patientFactory.js
│   │   └── attendanceFactory.js
│   ├── unit/                        # Service unit tests (>=70% coverage target)
│   │   ├── services/
│   │   └── utils/
│   ├── integration/                 # API + DB integration tests
│   │   └── routes/
│   └── components/                  # React component tests
│       ├── atoms/
│       └── molecules/
│
├── docs/                            # API documentation (Postman collection)
└── diagrams/                        # Architecture and flow diagrams
```

### Structure Rationale

- **client/src/api/ separate from store/:** API layer handles HTTP concerns (interceptors, base URL, error transformation). Store handles state transitions. Separation prevents thunks from becoming god objects that mix HTTP and state logic.
- **Atomic Design components/:** Enforces reusable, testable UI. Atoms are purely presentational. Molecules combine atoms with minimal logic. Organisms are feature-specific composites. Pages assemble organisms with routing. This maps naturally to the three user roles (admin, physio, patient) who share atoms and molecules but have distinct organisms and pages.
- **server/src/services/ as the core:** NFR-06.1 mandates all business logic in services. BaseService provides shared CRUD; children override/add domain methods. Controllers are intentionally thin (5-10 lines each), preventing the common Express anti-pattern of business logic leaking into route handlers.
- **server/src/sockets/ + server/src/jobs/ as separate concerns:** Socket.IO handlers and cron jobs are cross-cutting — they don't belong to any single domain service. Isolating them prevents circular dependencies with services and keeps the service layer pure.
- **server/src/utils/eventBus.js as decoupling layer:** Services emit domain events (`checkin.completed`, `absence.detected`). Socket handler and cron job subscribe. Services never import socket or cron code directly, making them independently testable.

## Architectural Patterns

### Pattern 1: MVC + Service Layer (Primary Architecture)

**What:** Strict separation where Models define schema, Views are the React frontend, Controllers are thin HTTP adapters, and Services contain ALL business logic. Every service inherits from BaseService which provides common CRUD operations.

**When to use:** Always — this is a hard NFR-06.1 requirement for the project.

**Trade-offs:**
- Pro: Testable — services can be unit-tested without Express or MongoDB
- Pro: Enforced logic location — no scattered business rules across controllers
- Pro: Consistent — all features follow the same pattern, critical for solo dev speed
- Con: More files per feature (model + service + controller + route)
- Con: Overkill for trivial CRUD, but required by course constraints

**Example:**
```javascript
// server/src/services/BaseService.js
class BaseService {
  constructor(model) {
    this.model = model;
  }
  async findById(id) { return this.model.findById(id); }
  async create(data) { return this.model.create(data); }
  async update(id, data) {
    return this.model.findByIdAndUpdate(id, data, { new: true });
  }
  async delete(id) { return this.model.findByIdAndDelete(id); }
}

// server/src/services/AttendanceService.js
class AttendanceService extends BaseService {
  constructor() { super(AttendanceRecord); }

  async checkIn({ patientId, method, adminId }) {
    // Strategy pattern: QR vs Manual share this entry point
    const patient = await PatientService.getInstance()
      .getWithBalance(patientId);

    if (patient.sessionBalance <= 0) {
      // Warn but allow per requirements (on-hold patients)
      eventBus.emit('balance.zero', { patientId });
    }

    // Atomic balance decrement (prevents race condition)
    const updated = await Patient.findOneAndUpdate(
      { _id: patientId, sessionsRemaining: { $gt: 0 } },
      { $inc: { sessionsRemaining: -1 } },
      { new: true }
    );

    const record = await this.create({
      patientId, method, adminId,
      checkInTime: new Date()
    });

    // Emit event for real-time alerts
    eventBus.emit('checkin.completed', { patientId, record });
    return record;
  }
}

// server/src/controllers/attendanceController.js — THIN
const checkIn = async (req, res, next) => {
  try {
    const result = await attendanceService.checkIn(req.body);
    res.status(201).json(result);
  } catch (err) { next(err); }
};
```

### Pattern 2: Observer (EventBus -> Socket.IO)

**What:** A singleton EventBus implements the Observer pattern. Services emit domain events. The Socket.IO handler subscribes to these events and pushes real-time updates to the appropriate dashboard rooms (`admin`, `physio`).

**When to use:** For any side effect that needs to notify connected clients in real-time — check-in alerts, low-balance warnings, absence detection, clinical note popups.

**Trade-offs:**
- Pro: Decoupled — services don't know about Socket.IO
- Pro: Testable — can test services without socket connections
- Pro: Extensible — add new subscribers (e.g., email notifications) without touching services
- Con: Indirect — event flow is less obvious than direct function calls
- Con: Singleton-in-tests pitfall — must add `reset()` method for test isolation

**Example:**
```javascript
// server/src/utils/eventBus.js
const EventEmitter = require('events');
class EventBus extends EventEmitter {
  constructor() { super(); }
  reset() { this.removeAllListeners(); } // Critical for tests
}
module.exports = new EventBus(); // Singleton

// server/src/services/AttendanceService.js (emitter — doesn't know about Socket)
eventBus.emit('checkin.completed', {
  patientId, record, balance: updated.sessionsRemaining
});

// server/src/sockets/handler.js (subscriber — doesn't know about services)
eventBus.on('checkin.completed', ({ patientId, record, balance }) => {
  // Push to physio room for clinical notes popup
  io.to('physio').emit('patient:checkin', { patientId, record });
  // Push to admin room for low-balance alert
  if (balance <= 2) {
    io.to('admin').emit('alert:lowBalance', { patientId, balance });
  }
});
```

### Pattern 3: Strategy (AttendanceService.checkIn)

**What:** The `AttendanceService.checkIn()` method accepts a `method` parameter (`'qr'` or `'manual'`) and uses the Strategy pattern internally to handle differences (QR: no adminId, uses offline queue; Manual: requires adminId, audit trail). Both paths share the same balance validation, decrement logic, and event emission.

**When to use:** Whenever two flows share 90% of logic but differ in input source and validation. This avoids duplicating the entire check-in flow.

**Trade-offs:**
- Pro: DRY — shared balance logic, event emission, and validation in one place
- Pro: Single entry point — both QR and manual go through one method, easier to test
- Con: Method gets complex if strategies diverge significantly
- Con: Need clear documentation of which params are required per method

**Example:**
```javascript
// server/src/services/AttendanceService.js
async checkIn({ patientId, method, adminId }) {
  if (method === 'manual' && !adminId) {
    throw new AppError('ADMIN_REQUIRED_FOR_MANUAL', 400);
  }
  // Shared logic: balance check, atomic decrement, record creation, event emission
  // Only the method field and adminId presence differ between strategies
}
```

### Pattern 4: Singleton (DB Connection + EventBus)

**What:** Database connection and EventBus are singletons — one instance shared across the entire server process. This prevents connection pool exhaustion (multiple Mongoose connections) and ensures event subscribers see all emissions.

**When to use:** For infrastructure objects that must be globally shared. Do NOT use for services (use DI or module-level instances instead).

**Trade-offs:**
- Pro: Consistent state — one event bus, one connection pool
- Pro: Memory efficient — no duplicate connections or listeners
- Con: Test isolation requires explicit `reset()` or `jest.isolateModules()`
- Con: Hidden dependency — importers don't see the singleton in constructor signatures

### Pattern 5: Middleware Chain (Security Pipeline)

**What:** Every HTTP request passes through a fixed sequence of middleware before reaching route handlers: cors -> helmet -> json -> sanitize -> rateLimiter -> auth (on protected routes) -> route handler -> errorHandler (on errors).

**When to use:** For all Express routes. The order matters — sanitize before auth to prevent injection, auth before routes to enforce RBAC, errorHandler last to catch all errors.

**Example:**
```javascript
// server/src/app.js
const app = express();
app.use(cors(corsConfig));
app.use(helmet());
app.use(express.json({ limit: '10kb' }));
app.use(mongoSanitize());
app.use(rateLimiter);
app.use('/api/auth', authRoutes);        // Public
app.use('/api/patients', auth('admin'), patientRoutes);  // Protected
app.use(errorHandler);  // Last — catches all AppError throws
```

## Data Flow

### Request Flow (Check-In — the critical path)

```
Patient scans QR
     |
     v
[QR Scanner Component]  ---(offline?)--->  [IndexedDB Queue]
     |                                         |
     v                                         v
[Redux: dispatch(checkIn)]            [on reconnect: syncAll()]
     |
     v
[API: POST /api/attendance]  <--- Axios interceptor adds JWT
     |
     v
[Security Chain: cors -> helmet -> json -> sanitize -> rateLimit -> auth]
     |
     v
[authController: verify role]  ---role OK--->  [attendanceRoutes]
     |
     v
[attendanceController.checkIn(req, res, next)]
     |  extract: { patientId, method, adminId } from req.body
     v
[AttendanceService.checkIn({ patientId, method, adminId })]
     |  1. Patient.findOneAndUpdate({ _id, sessionsRemaining: {$gt:0} }, {$inc: {-1}})
     |  2. AttendanceRecord.create({ patientId, method, adminId, checkInTime })
     |  3. eventBus.emit('checkin.completed', { patientId, record, balance })
     v
[Controller: res.status(201).json(record)]
     |
     v  (parallel, async)
[EventBus -> Socket.IO Handler]
     |                    |
     v                    v
io.to('physio')       io.to('admin')
emit('patient:checkin')  emit('alert:lowBalance')
     |                    |
     v                    v
[Physio Dashboard]    [Admin Dashboard]
(Clinical notes popup)  (Low balance alert)
```

### State Management Flow

```
[Redux Store]
     |
     |-- authSlice:     user, token, role, lockoutStatus
     |-- patientSlice:  patients[], selectedPatient, loading
     |-- attendanceSlice: todayRecords[], checkInStatus
     |-- alertSlice:    activeAlerts[], dismissed[]
     |-- companySlice:  companies[], contracts[]
     |-- treatmentSlice: programs[], modalities
     |-- uiSlice:       sidebarOpen, language, modals
     |
     v  (each slice uses createAsyncThunk)
[API Layer (axios.js)]
     |  interceptors: attach JWT, handle 401 (redirect to login)
     |  base URL: process.env.REACT_APP_API_URL
     v
[Express Backend]
```

### Key Data Flows

1. **Check-In Flow (FR-02, FR-03):** QR scan or manual entry -> AttendanceService.checkIn() -> atomic balance decrement ($inc) + attendance record creation (transaction) -> EventBus emission -> Socket.IO push to physio/admin dashboards. This is the most critical data flow — it must be atomic, real-time, and accurate.

2. **Absence Detection Flow (FR-07):** node-cron fires daily at 9AM Cairo -> AbsenceService.checkConsecutiveAbsences() -> query attendance_records for patients with no check-in today -> count consecutive missed days -> if >=2: create Alert document + SMSService.send() -> EventBus emission -> Socket.IO push to admin dashboard.

3. **Patient Registration Flow (FR-01):** Admin form -> PatientService.register() -> create Patient document with sessionsRemaining, generate QR code (patient ID encoded) -> return patient + QR image. The QR code is generated client-side from the patient ID — no server-side image storage needed.

4. **Clinical Note Alert Flow (FR-06):** On check-in, PhysioDashboard queries ClinicalNoteService.getActiveForPatient() -> returns notes with severity levels -> Critical/Warning notes displayed as persistent popups on patient card -> physio must acknowledge before proceeding.

5. **Balance Top-Up Flow:** Admin form -> PatientService.topUp(patientId, amount, mode) -> if mode='add': $inc sessionsRemaining by amount; if mode='reset': $set sessionsRemaining to amount -> EventBus emission for low-balance alert resolution.

6. **Offline Sync Flow:** Check-in attempt while offline -> write to IndexedDB queue (with client UUID for idempotency) -> show "queued" UI badge -> on `online` event or Socket.IO reconnect -> POST each queued check-in to `/api/attendance/sync` -> server processes each with idempotency check (UUID dedup) -> clear from IndexedDB on success.

## Component Communication Map

```
                    ┌─────────────────────────────────────┐
                    │           EVENT BUS                  │
                    │  (Observer Pattern - Singleton)      │
                    │                                      │
                    │  Events Emitted:                     │
                    │  * checkin.completed                 │
                    │  * balance.low                       │
                    │  * balance.zero                      │
                    │  * absence.detected                  │
                    │  * alert.created                     │
                    └───┬──────────┬──────────┬────────────┘
                        |          |          |
            ┌───────────┘          |          └───────────┐
            v                      v                      v
    ┌───────────────┐    ┌───────────────┐    ┌───────────────┐
    │ Socket.IO     │    │ Future:       │    │ Alert         │
    │ Handler       │    │ Email/SMS     │    │ Service       │
    │ (push to      │    │ notifications │    │ (persist to   │
    │  dashboards)  │    │               │    │  DB)          │
    └───────┬───────┘    └───────────────┘    └───────────────┘
            |
    ┌───────┴───────┐
    │  Socket Rooms │
    │  * admin      │
    │  * physio     │
    └───────┬───────┘
            |
    ┌───────┴───────────────────┐
    │                           │
    v                           v
Admin Dashboard          Physio Dashboard
(alerts, low balance)   (patient check-in, clinical notes)
```

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| Service <-> Model | Direct Mongoose calls | Services own their primary model; cross-model access via service methods (never direct model import from another service's model) |
| Service <-> EventBus | `eventBus.emit()` only | Services never subscribe to events — they only emit. Subscribers are Socket handlers, cron jobs, and cross-cutting concerns |
| Controller <-> Service | Direct method calls | One controller per service. Controllers never call multiple services directly — orchestration belongs in a service method |
| Socket Handler <-> EventBus | `eventBus.on()` only | Socket handler subscribes to events and translates them to Socket.IO emissions. Never calls services directly |
| Cron Job <-> Service | Direct method calls | AbsenceChecker calls `AbsenceService.runDailyCheck()`. The job is just a scheduler; logic lives in the service |
| Frontend <-> Backend | Axios HTTP + Socket.IO WS | HTTP for CRUD operations. Socket.IO for real-time push only (never for request-response). Offline queue bridges gaps |

## Build Order (Dependencies Between Components)

This is the recommended implementation order based on component dependencies. Each row depends on the rows above it being complete.

| Order | Component | Depends On | Why This Order | Maps To |
|-------|-----------|------------|----------------|---------|
| 1 | Project scaffolding + env config | Nothing | Foundation for everything | Infrastructure |
| 2 | DB connection singleton + all 8 Mongoose models | Project scaffolding | Services need models to operate | Data layer |
| 3 | Security middleware chain (cors, helmet, sanitize, rateLimit, errorHandler) | Project scaffolding | All routes need protection | Security |
| 4 | EventBus singleton | Project scaffolding | Services emit events from day one | Cross-cutting |
| 5 | BaseService + AuthService + Auth model | DB, middleware, EventBus | Auth gates every other feature | FR-11 |
| 6 | Auth routes + controller + JWT middleware | AuthService | Login must work before protected endpoints | FR-11 |
| 7 | React app scaffolding + Vite + Tailwind + RTL i18n | Nothing (parallel with server) | UI foundation must have RTL from day one | NFR-04 |
| 8 | Redux store + authSlice + Axios interceptors | React scaffolding, Auth API | Frontend auth flow depends on API | FR-11 |
| 9 | Patient model + PatientService + routes/controller | Auth, BaseService | Patient is referenced by almost everything | FR-01, FR-05 |
| 10 | Company model + CompanyService + routes/controller | Auth, BaseService | Companies are referenced by patients | FR-04 |
| 11 | AttendanceService (check-in, balance decrement) | PatientService, EventBus | Core business logic — depends on patient balance | FR-02, FR-03 |
| 12 | ClinicalNoteService + DoctorVisitNoteService | PatientService | Notes are per-patient | FR-06, FR-08 |
| 13 | TreatmentService | PatientService | Treatment programs are per-patient | FR-09 |
| 14 | AlertService | PatientService, AttendanceService | Alerts reference patients and attendance | FR-05, FR-07 |
| 15 | Socket.IO server + handler + EventBus subscriptions | EventBus, all services | Pushes real-time updates from events | Cross-cutting |
| 16 | node-cron absence checker + AbsenceService | AttendanceService, AlertService, SmsService | Needs attendance records + SMS capability | FR-07 |
| 17 | SmsService (Twilio + Log implementations) | Project scaffolding | Needed by absence detector | FR-07 |
| 18 | DashboardService (aggregation queries) | All domain services | Dashboard shows data from all domains | FR-10 |
| 19 | Patient portal (read-only views) | All patient-related APIs | Portal displays aggregated patient data | FR-12 |
| 20 | Offline queue (client-side IndexedDB) | Attendance API | Queue syncs to check-in endpoint | FR-02 |
| 21 | Integration testing + E2E flows | All components | Validates complete workflows | NFR-06 |

### Build Order Rationale

- **Auth first (steps 5-6, 8):** Every protected endpoint requires JWT middleware. Building auth first means all subsequent features are built with security from the start, not retrofitted.
- **RTL i18n from day one (step 7):** Per PITFALLS.md, retrofitting RTL costs 3-5x more. The Tailwind config and i18n setup must exist before any component is written.
- **Patient before Attendance (9 before 11):** Attendance records reference patients. Session balance lives on the Patient model. AttendanceService cannot exist without PatientService.
- **Services before Socket.IO (5-14 before 15):** Socket.IO handler subscribes to EventBus events that services emit. Build the emitters first, then wire up the subscribers.
- **SmsService before AbsenceService (17 before 16):** AbsenceService depends on SmsService for SMS alerts. However, SmsService is simple (Twilio wrapper) and can be built in parallel with other services if the interface is defined first.
- **Offline queue late (step 20):** The queue is a client-side optimization that wraps the existing check-in API. It doesn't change server behavior — it just adds client-side persistence and a sync endpoint.

## Anti-Patterns

### Anti-Pattern 1: Fat Controllers

**What people do:** Put business logic (balance validation, balance decrement, event emission) directly in Express route handlers or controllers.

**Why it's wrong:** Violates NFR-06.1 (MVC + Service Layer enforced). Logic becomes untestable without Express mock setup. Business rules scatter across files. Can't achieve 70% service test coverage.

**Do this instead:** Controllers are exactly 5-10 lines: extract params from req, call one service method, return res.json or next(err). If you need more than that, the logic belongs in a service method.

### Anti-Pattern 2: Read-Then-Write Balance Updates

**What people do:** `const patient = await Patient.findById(id); patient.sessionsRemaining--; await patient.save();`

**Why it's wrong:** Race condition under concurrent check-ins. Two requests both read balance=2, both decrement to 1, both save 1. Patient had 2 sessions, got 2 check-ins, but balance shows 1 instead of 0. This violates the core value proposition.

**Do this instead:** Use `Patient.findOneAndUpdate({ _id, sessionsRemaining: { $gt: 0 } }, { $inc: { sessionsRemaining: -1 } }, { new: true })`. Single atomic operation. If balance is 0, query returns null — check-in denied.

### Anti-Pattern 3: Socket.IO Listeners Inside Connect Handler

**What people do:** Register `socket.on('alert:new', handler)` inside the `socket.on('connect', ...)` callback.

**Why it's wrong:** Listeners accumulate on each reconnect. After 5 reconnects, every alert fires 5 times. The physio dashboard shows duplicate popups.

**Do this instead:** Register data event listeners OUTSIDE the connect handler. Use the connect handler only for rejoining rooms and requesting missed state. Use Socket.IO's `connectionStateRecovery` (v4.6+) for automatic packet replay.

### Anti-Pattern 4: In-Memory Offline Queue

**What people do:** Store offline check-ins in a JavaScript array or React state: `const queue = []; queue.push(checkInData);`

**Why it's wrong:** Queue is lost on page refresh, browser tab close, or React hot reload. Patient was told "checked in" but server never received the record. Session balance was never decremented. This directly violates the core value.

**Do this instead:** Use IndexedDB (via `idb` library) for persistent offline queue. Queue survives browser refresh. Add client-generated UUID for idempotency. Show queue count in UI.

### Anti-Pattern 5: Cross-Model Direct Access from Services

**What people do:** In `AttendanceService`, directly import and query the `Patient` model: `const patient = await Patient.findById(id);`

**Why it's wrong:** Couples AttendanceService to Patient model's schema. If Patient schema changes, AttendanceService breaks. Violates service isolation.

**Do this instead:** Call `PatientService.getInstance().getWithBalance(id)` — access patient data through its own service's public API. This way, only PatientService needs to change when the Patient schema evolves.

### Anti-Pattern 6: Building English First, Adding Arabic Later

**What people do:** Build the entire UI in English, then "add i18n" at the end by wrapping strings in `t()` and flipping to RTL.

**Why it's wrong:** RTL is not just translation — it's a different layout direction. Hardcoded `ml-4`, `pr-2`, `text-left`, `float-left` must be replaced in every component. Retrofitting costs 3-5x more than building it in from day one. Arabic is the primary language for this Egyptian clinic.

**Do this instead:** Build Arabic RTL first. Use Tailwind logical properties (`ms-4`, `pe-2`, `text-start`). Set `dir="rtl"` on `<html>` from the first render. English LTR is the "translation" you add later.

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| MongoDB Atlas | Mongoose ODM connection singleton | Connect on server startup. Use `mongoose.connect()` with connection pooling. Free tier M0: 500 conn limit, sufficient for clinic scale. Enable daily backups (7-day retention). |
| Socket.IO Client | WebSocket via `io()` with auto-reconnect | Client connects to Render backend URL. Use `connectionStateRecovery` (v4.6+) for automatic packet replay after short disconnects. Register listeners outside connect handler. |
| Twilio SMS | REST API via `twilio` Node SDK | `SmsService` interface with two implementations: `TwilioSmsService` (production) and `LogSmsService` (dev/demo). Trial account only sends to verified numbers — document this limitation. Egyptian numbers require `+20` prefix. |
| Vercel Hosting | Auto-deploy on push to main | Frontend SPA. Configure `vercel.json` with rewrites for React Router. No server-side logic. API calls go to Render backend. |
| Render Hosting | Persistent Node.js web service | Required for Socket.IO (persistent WebSocket connections) and node-cron (24/7 process). Free tier spins down after 15min idle — implement keep-alive ping. Frankfurt region (closest to Egypt). |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| Frontend <-> Backend API | Axios HTTP (REST) | JWT in Authorization header. All CRUD via REST. Socket.IO for push only. |
| Frontend <-> Backend Real-time | Socket.IO WebSocket | Client subscribes to rooms based on role. Receives push alerts. Never used for request-response. |
| Service <-> Service | Direct method calls via service instances | AttendanceService calls PatientService methods. Never imports another service's model directly. |
| Service <-> EventBus | `eventBus.emit()` only | Services are emitters, never subscribers. This keeps services focused and testable. |
| EventBus <-> Socket.IO | `eventBus.on()` in socket handler | Socket handler subscribes and translates to Socket.IO room emissions. |
| EventBus <-> Cron Job | `eventBus.emit()` from AbsenceService | Cron job calls service method; service emits events. Job is just a scheduler. |
| Offline Queue <-> API | POST `/api/attendance/sync` | Batch sync endpoint. Each queued check-in has client UUID for idempotency. |

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| 0-200 patients (current) | Single Render instance, MongoDB Atlas M0 free tier, monolith is fine. No caching needed. Socket.IO in-memory adapter sufficient. |
| 200-2000 patients | Add MongoDB indexes on `attendance_records.patientId + checkInTime`. Pre-aggregate dashboard stats. Consider Render paid tier ($7/mo) for no spin-down. Add Redis for Socket.IO adapter if scaling to multiple server instances. |
| 2000+ patients | Pagination on all list endpoints. Cursor-based pagination for attendance history. Redis caching for dashboard aggregations. Consider separate read replicas for MongoDB. Upgrade to MongoDB Atlas M2+ for more connections. |

### Scaling Priorities

1. **First bottleneck: Dashboard aggregation performance** — Raw attendance record queries slow down as records grow. Fix: Pre-aggregate daily summary document updated on each check-in. Dashboard reads summary, not raw records. This hits at ~1000 records (within first month of 200-patient clinic).

2. **Second bottleneck: Render free tier spin-down** — Socket.IO connections and cron jobs die during idle. Fix: Keep-alive ping from UptimeRobot every 14 minutes. Startup-check pattern for missed cron runs. Budget for Render paid tier if reliability matters.

3. **Third bottleneck: MongoDB Atlas M0 connection limit** — 500 concurrent connections. Fix: Monitor connection pool. Use Mongoose connection pooling (default 5 connections). Sufficient for 50 concurrent users. Upgrade to M2 if needed.

## Mongoose Schema Relationships

```
User (auth + roles)
 ├── role: 'admin' | 'physio' | 'patient'
 ├── phone: String (unique, Egyptian format)
 └── password: String (bcrypt 10 rounds)

Patient (core entity)
 ├── userId: ref -> User (patient login)
 ├── companyId: ref -> Company (null if self-pay)
 ├── sessionsRemaining: Number
 ├── sessionLimits: { daily, weekly, monthly }
 ├── customPrice: Number (self-pay patients)
 ├── status: 'active' | 'on-hold' | 'discharged'
 ├── qrCode: String (patient ID encoded, generated client-side)
 └── branchId: String (reserved for future, unused in current scope)

Company (billing entity)
 ├── name: String
 ├── contactPhone: String
 └── contracts: [{
       packageSize: Number,
       priceEGP: Number,
       startDate: Date,
       endDate: Date,
       active: Boolean
     }]

AttendanceRecord (check-in log)
 ├── patientId: ref -> Patient
 ├── method: 'qr' | 'manual'
 ├── adminId: ref -> User (for manual check-in audit trail)
 ├── checkInTime: Date
 └── idempotencyKey: String (client UUID for offline sync dedup)

ClinicalNote (per patient)
 ├── patientId: ref -> Patient
 ├── createdBy: ref -> User (physio)
 ├── severity: 'info' | 'warning' | 'critical'
 ├── note: String
 └── active: Boolean

DoctorVisitNote (per patient visit)
 ├── patientId: ref -> Patient
 ├── visitDate: Date
 ├── note: String
 ├── acknowledged: Boolean
 ├── acknowledgedBy: ref -> User (physio)
 └── acknowledgedAt: Date

TreatmentProgram (per patient)
 ├── patientId: ref -> Patient
 ├── modalities: [{
       type: 'MAGN' | 'TENS' | 'LASER' | 'IR' | 'MASSAGE' | 'US',
       duration: Number (minutes),
       active: Boolean
     }]
 └── active: Boolean

Alert (system-generated)
 ├── patientId: ref -> Patient
 ├── type: 'low-balance' | 'absence' | 'zero-balance'
 ├── severity: 'info' | 'warning' | 'critical'
 ├── message: String
 ├── dismissed: Boolean
 └── dismissedBy: ref -> User (admin)
```

### Key Schema Design Decisions

1. **`sessionsRemaining` on Patient, not derived from contract:** Admin manually enters balance. Contract is reference, not rule. This matches the project requirement that "session balance is manually entered by admin at registration."

2. **`contracts` as embedded array on Company, not separate collection:** Multiple contracts per company, but contracts are always accessed with the company. Embedding avoids joins and keeps the billing view simple. Max ~10-20 contracts per company — no risk of the 16MB document limit.

3. **`idempotencyKey` on AttendanceRecord:** Client-generated UUID for offline queue deduplication. Indexed with `unique: true`. Prevents double-decrement when offline check-ins sync after reconnect.

4. **`status` field on Patient (not computed):** On-hold and discharged are admin-manual states with system alerts. Not auto-derived from balance (admin can override). Enables the requirement that "on-hold patients can still check in (system warns but allows)."

5. **`branchId` reserved but unused in current scope:** Field exists on Patient for future multi-branch support. All current-scope queries ignore it. Adding it now prevents a future schema migration.

## Sources

- Redux Toolkit official docs: Usage Guide (https://redux-toolkit.js.org/usage/usage-guide) — createSlice, createAsyncThunk, createEntityAdapter patterns
- Socket.IO official docs: Rooms (https://socket.io/docs/v4/rooms/) — room-based broadcasting, join/leave, adapter implementation
- Socket.IO official docs: Server Options (https://socket.io/docs/v4/server-options/) — connectionStateRecovery, CORS config, pingInterval/pingTimeout
- Socket.IO official docs: Connection State Recovery (https://socket.io/docs/v4/connection-state-recovery/) — maxDisconnectionDuration, skipMiddlewares, socket.recovered
- Mongoose official docs: Schemas (https://mongoosejs.com/docs/guide.html) — schema definition, timestamps, virtuals, indexes, middleware hooks
- Twilio official docs: SMS Quickstart Node.js (https://www.twilio.com/docs/sms/quickstart/node) — Node SDK usage, E.164 format, environment variable setup
- PROJECT.md architecture section — MVC + Service Layer, Atomic Design, EventBus, Strategy pattern, deployment split rationale

---
*Architecture research for: Life Sport — Physical Therapy Clinic Management System*
*Researched: 2026-04-27*
