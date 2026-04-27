# FOLDER_STRUCTURE — Life Sport
## Full Project Directory with Member Ownership
### CS347 | MSA University 2026

> **Owner Legend:** M1 = Mohamed Salah · M2 = Shahd · M3 = Mariam · M4 = Lina · M5 = Mazen · M6 = Yehia

---

```
life-sport/
│
├── .github/
│   └── workflows/
│       └── ci.yml                         # M1 + M6 — lint → test → deploy (Vercel + Render)
│
├── client/                                # React + Vite frontend
│   ├── public/
│   │   └── locales/                       # Static i18n files (fallback)
│   ├── index.html
│   ├── vite.config.js                     # M4
│   ├── tailwind.config.js                 # M4
│   └── src/
│       ├── main.jsx                       # M4 — app entry, i18n init, Redux Provider
│       ├── App.jsx                        # M4 — root routing
│       │
│       ├── i18n/                          # M4
│       │   ├── index.js                   # react-i18next setup, dir toggle
│       │   └── locales/
│       │       ├── ar.json                # Arabic translations (all keys)
│       │       └── en.json                # English translations (all keys)
│       │
│       ├── store/                         # Redux Toolkit
│       │   ├── index.js                   # M4 — store configuration
│       │   └── slices/
│       │       ├── authSlice.js           # M4 — login state, token, role
│       │       └── alertSlice.js          # M5 — incoming real-time alerts
│       │
│       ├── services/
│       │   └── api.js                     # M4 — Axios instance + JWT interceptor
│       │
│       ├── hooks/
│       │   ├── useAuth.js                 # M4 — auth state helpers, redirect logic
│       │   ├── useQRScanner.js            # M4 — html5-qrcode lifecycle wrapper
│       │   ├── useSocket.js               # M5 — Socket.IO connect/disconnect/events
│       │   └── useAlerts.js               # M5 — subscribe to alerts, dismiss
│       │
│       ├── components/
│       │   ├── atoms/                     # M4 — smallest reusable UI units
│       │   │   ├── Button.jsx
│       │   │   ├── Input.jsx
│       │   │   ├── Badge.jsx              # severity colors: info/warning/critical
│       │   │   ├── Modal.jsx
│       │   │   ├── Spinner.jsx
│       │   │   └── LanguageToggle.jsx     # AR ⇄ EN toggle button
│       │   │
│       │   ├── molecules/                 # M4 — composed from atoms
│       │   │   ├── PatientCard.jsx
│       │   │   ├── AlertBanner.jsx
│       │   │   └── SearchBar.jsx
│       │   │
│       │   └── organisms/                # M5 — complex feature components
│       │       ├── ClinicalNotePopup.jsx          # FR-06: severity popup on check-in
│       │       ├── DoctorVisitNoteBanner.jsx       # FR-08: unread banner, acknowledge
│       │       ├── AlertsList.jsx                  # FR-07: absence + low balance list
│       │       ├── TreatmentProgramEditor.jsx      # FR-09: modality toggles + durations
│       │       └── AttendanceHistoryTable.jsx      # FR-12: patient history table
│       │
│       └── pages/
│           ├── auth/
│           │   └── LoginPage.jsx          # M4 — shared login for all roles
│           │
│           ├── admin/                     # M4
│           │   ├── AdminLayout.jsx        # sidebar, nav, language toggle
│           │   ├── DashboardPage.jsx      # FR-10: stats, alerts, billing summary
│           │   ├── CheckInPage.jsx        # FR-02: QR scanner UI
│           │   ├── ManualCheckInPage.jsx  # FR-03: search + manual check-in
│           │   ├── PatientsPage.jsx       # patient list, search, filter
│           │   ├── NewPatientPage.jsx     # FR-01: full registration form + QR display
│           │   └── CompaniesPage.jsx      # FR-04: company + contract management
│           │
│           ├── physio/                    # M5
│           │   ├── PhysioLayout.jsx
│           │   ├── PhysioDashboardPage.jsx  # today's patients, note popups
│           │   └── PatientNotesPage.jsx     # write clinical notes, view doctor notes
│           │
│           ├── patient/                   # M5
│           │   ├── PatientLayout.jsx
│           │   └── PatientDashboardPage.jsx # FR-12: read-only patient portal
│           │
│           └── shared/
│               └── BillingPage.jsx        # M6 — monthly billing per company
│
├── server/                                # Node.js + Express backend
│   ├── .env.example                       # M1
│   ├── package.json                       # M1
│   ├── server.js                          # M1 — HTTP + Socket.IO server bootstrap
│   │
│   └── src/
│       ├── app.js                         # M1 — Express app, all middleware
│       │
│       ├── config/
│       │   ├── db.js                      # M1 — Mongoose connection (Singleton)
│       │   └── env.js                     # M1 — validated environment variables
│       │
│       ├── models/                        # Mongoose schemas
│       │   ├── User.js                    # M1 — phone auth, role, lockout
│       │   ├── Patient.js                 # M2 — sessionLimits, qrCode, branch_id
│       │   ├── AttendanceRecord.js        # M2 — method, auditAdminId, syncPending
│       │   ├── TreatmentProgram.js        # M2 — modalities, durations, active flags
│       │   ├── Company.js                 # M3 — embedded contracts array
│       │   ├── ClinicalNote.js            # M3 — severity, active, acknowledgedBy
│       │   ├── DoctorVisitNote.js         # M3 — visitDate, doctorType, acknowledged
│       │   └── Alert.js                   # M3 — type, status: open/contacted/suppressed
│       │
│       ├── services/                      # All business logic — MVC service layer
│       │   ├── BaseService.js             # M1 — throwError, paginate helpers
│       │   ├── AuthService.js             # M1 — login, JWT, lockout, password reset
│       │   ├── PatientService.js          # M2 — CRUD, QR gen, session limit config
│       │   ├── AttendanceService.js       # M2 — checkIn (Strategy), limit validation
│       │   ├── TreatmentService.js        # M2 — modality assignment
│       │   ├── CompanyService.js          # M3 — company + multi-contract CRUD
│       │   ├── ClinicalNoteService.js     # M3 — create, activate, acknowledge
│       │   ├── DoctorVisitNoteService.js  # M3 — create, mark read, acknowledge
│       │   ├── AlertService.js            # M3 — absence/low-balance alerts, dismiss
│       │   └── DashboardService.js        # M6 — today stats, billing aggregation
│       │
│       ├── controllers/                   # Thin controllers — delegate to services
│       │   ├── BaseController.js          # M1 — sendSuccess, sendError wrappers
│       │   ├── AuthController.js          # M1
│       │   ├── PatientController.js       # M2
│       │   ├── AttendanceController.js    # M2
│       │   ├── TreatmentController.js     # M2
│       │   ├── CompanyController.js       # M3
│       │   ├── NoteController.js          # M3 — handles clinical + doctor visit notes
│       │   ├── AlertController.js         # M3
│       │   └── DashboardController.js     # M6
│       │
│       ├── routes/
│       │   ├── auth.routes.js             # M1 — POST /api/auth/login, /logout
│       │   ├── patient.routes.js          # M2 — CRUD /api/patients
│       │   ├── attendance.routes.js       # M2 — POST /api/attendance/checkin
│       │   ├── treatment.routes.js        # M2 — /api/treatment
│       │   ├── company.routes.js          # M3 — CRUD /api/companies
│       │   ├── note.routes.js             # M3 — /api/notes/clinical, /api/notes/doctor
│       │   ├── alert.routes.js            # M3 — /api/alerts
│       │   └── dashboard.routes.js        # M6 — GET /api/dashboard
│       │
│       ├── middleware/
│       │   ├── auth.middleware.js         # M1 — verify JWT on every request
│       │   ├── role.guard.js              # M1 — enforce role permissions per route
│       │   ├── errorHandler.js            # M1 — global error response formatter
│       │   └── rateLimiter.js             # M1 — express-rate-limit config
│       │
│       ├── utils/
│       │   ├── jwt.js                     # M1 — sign, verify helpers
│       │   ├── eventBus.js                # M1 — EventEmitter Singleton
│       │   ├── asyncWrapper.js            # M1 — wraps async controllers
│       │   ├── qrGenerator.js             # M2 — qrcode library wrapper
│       │   └── offlineQueue.js            # M2 — queue check-ins during outage
│       │
│       ├── jobs/
│       │   └── absenceChecker.js          # M3 — node-cron daily, Africa/Cairo
│       │
│       └── sockets/
│           └── alertHandler.js            # M3 — Socket.IO event → dashboard push
│
├── tests/                                 # All tests — owned by M6 (setup) + each member (unit)
│   ├── setup.js                           # M6 — Jest config, MongoDB Memory Server
│   │
│   ├── factories/                         # M6 — Factory pattern for test data
│   │   ├── userFactory.js
│   │   ├── patientFactory.js
│   │   ├── attendanceFactory.js
│   │   └── alertFactory.js
│   │
│   ├── unit/                              # Per-service unit tests
│   │   ├── AuthService.test.js            # M1
│   │   ├── PatientService.test.js         # M2
│   │   ├── AttendanceService.test.js      # M2
│   │   ├── TreatmentService.test.js       # M2
│   │   ├── CompanyService.test.js         # M3
│   │   ├── AlertService.test.js           # M3
│   │   ├── ClinicalNoteService.test.js    # M3
│   │   └── DoctorVisitNoteService.test.js # M3
│   │
│   ├── integration/                       # M6
│   │   ├── checkin.flow.test.js           # full QR + manual check-in flow
│   │   ├── auth.flow.test.js              # login, lockout, role guard
│   │   └── absenceCron.test.js            # absence detection trigger
│   │
│   └── components/                        # Frontend component tests
│       ├── LoginPage.test.jsx             # M4
│       ├── CheckInPage.test.jsx           # M4
│       ├── NewPatientPage.test.jsx        # M4
│       ├── ClinicalNotePopup.test.jsx     # M5
│       ├── DoctorVisitNoteBanner.test.jsx # M5
│       └── PatientDashboardPage.test.jsx  # M5
│
├── docs/                                  # All project documentation
│   ├── REQUIREMENTS.md                    # All FRs + NFRs (FR-01 → FR-12)
│   ├── PROJECT_OVERVIEW.md                # System summary + design decisions
│   ├── TECH_STACK.md                      # Technologies + patterns
│   ├── CONTRIBUTIONS.md                   # Per-member ownership
│   ├── TODO.md                            # Phase-by-phase tasks
│   ├── FOLDER_STRUCTURE.md                # This file
│   ├── DEPLOYMENT.md                      # M6 — step-by-step DigitalOcean guide
│   ├── PHASE1_SRS.md                      # Phase 1 submission
│   └── api.postman_collection.json        # M6 — all API endpoints documented
│
├── diagrams/                              # All UML + visual diagrams
│   ├── rich_picture.png                   # M4
│   ├── use_case_diagram.png               # M4
│   ├── class_diagram.png                  # M1
│   ├── sequence_checkin.png               # M2
│   ├── sequence_login.png                 # M5
│   └── sequence_absence_alert.png         # M2
│
├── client/
│   └── vercel.json                        # M6 — Vercel build config + SPA rewrites
├── server/
│   └── render.yaml                        # M6 — Render web service config
├── docker-compose.yml                     # M6 — local dev: MongoDB + backend + frontend (optional)
├── .gitignore
└── README.md                              # M1
```

---

## Ownership Summary

| Directory / File Group | Owner |
|---|---|
| `server/src/app.js`, `server.js`, `config/`, `middleware/`, `utils/jwt.js`, `utils/eventBus.js` | M1 — Mohamed Salah |
| `server/src/models/User.js`, `services/AuthService.js` | M1 — Mohamed Salah |
| `server/src/models/Patient.js`, `AttendanceRecord.js`, `TreatmentProgram.js` | M2 — Shahd |
| `server/src/services/PatientService.js`, `AttendanceService.js`, `TreatmentService.js` | M2 — Shahd |
| `server/src/models/Company.js`, `ClinicalNote.js`, `DoctorVisitNote.js`, `Alert.js` | M3 — Mariam |
| `server/src/services/CompanyService.js`, `AlertService.js`, `NoteServices` | M3 — Mariam |
| `server/src/jobs/absenceChecker.js`, `sockets/alertHandler.js` | M3 — Mariam |
| `client/src/i18n/`, `store/`, `services/api.js`, `hooks/useAuth.js`, `hooks/useQRScanner.js` | M4 — Lina |
| `client/src/components/atoms/`, `components/molecules/`, `pages/admin/`, `pages/auth/` | M4 — Lina |
| `client/src/components/organisms/`, `pages/physio/`, `pages/patient/` | M5 — Mazen |
| `client/src/hooks/useSocket.js`, `hooks/useAlerts.js`, `store/slices/alertSlice.js` | M5 — Mazen |
| `tests/setup.js`, `tests/factories/`, `tests/integration/` | M6 — Yehia |
| `client/vercel.json`, `server/render.yaml`, `docker-compose.yml`, `docs/DEPLOYMENT.md`, `docs/api.postman_collection.json` | M6 — Yehia |
