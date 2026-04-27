# TECH_STACK.md — Life Sport
## Full Technology Stack Reference
### CS347 | MSA University 2026

---

## 1. Frontend

| Technology | Version | Purpose |
|---|---|---|
| React | 18 | UI component framework |
| Vite | 5 | Build tool and dev server |
| Tailwind CSS | 3 | Utility-first CSS styling |
| Redux Toolkit | 2 | Global state management |
| React Router DOM | 6 | Client-side routing |
| Axios | 1.x | HTTP client with JWT interceptor |
| react-i18next | 14 | Bilingual AR/EN with language toggle |
| html5-qrcode | 2.x | Browser camera QR scanning (FR-02) |
| qrcode | 1.x | Server-side QR code image generation (FR-01) |
| Socket.IO Client | 4.x | Real-time alert delivery to dashboards |
| React Hook Form | 7 | Form state and validation |
| date-fns | 3 | Date formatting (Cairo timezone) |

---

## 2. Backend

| Technology | Version | Purpose |
|---|---|---|
| Node.js | ≥ 18 | JavaScript runtime |
| Express.js | 4.x | HTTP server and routing |
| Mongoose | 8.x | MongoDB ODM and schema validation |
| jsonwebtoken | 9.x | JWT generation and verification (FR-11) |
| bcrypt | 5.x | Password hashing — 10 salt rounds (NFR-02.1) |
| Socket.IO | 4.x | Real-time server push for alerts |
| node-cron | 3.x | Scheduled absence detection (FR-07, Africa/Cairo) |
| helmet | 7.x | HTTP security headers (NFR-02.7) |
| cors | 2.x | Cross-origin resource sharing |
| express-mongo-sanitize | 2.x | NoSQL injection prevention (NFR-02.7) |
| express-rate-limit | 7.x | Brute-force protection (FR-11 lockout) |
| dotenv | 16.x | Environment variable management |
| morgan | 1.x | HTTP request logging |
| multer | 1.x | File upload handling (QR images) |

---

## 3. Database

| Technology | Purpose |
|---|---|
| MongoDB Atlas | Cloud-hosted NoSQL database (NFR-02.4) |
| Mongoose | Schema definition, validation, and ODM |
| MongoDB Atlas Backups | Daily automated backups, 7-day retention (NFR-03.3) |

### Key Collections

| Collection | Maps to FR |
|---|---|
| `users` | FR-11 (Admin, Physio, Patient login) |
| `patients` | FR-01, FR-05 |
| `attendance_records` | FR-02, FR-03 |
| `companies` | FR-04 |
| `clinical_notes` | FR-06 |
| `doctor_visit_notes` | FR-08 |
| `treatment_programs` | FR-09 |
| `alerts` | FR-07 (absence), FR-05 (low balance) |

---

## 4. DevOps & Deployment

| Technology | Purpose |
|---|---|
| **Vercel** | Frontend hosting — auto-deploys React/Vite on push to `main` |
| **Render** | Backend hosting — persistent Node.js server (required for Socket.IO + node-cron) |
| **MongoDB Atlas** | Cloud-hosted database, free tier, daily backups |
| **GitHub Actions** | CI pipeline: lint → test on every PR; deploy on merge to `main` |
| **Docker Compose** | Local development environment parity (optional) |

> ⚠️ **Why not Vercel for the backend?**  
> Vercel runs **serverless functions** — they spin up per request and immediately shut down. This breaks:  
> - **Socket.IO** — requires a persistent TCP connection for real-time alert delivery (FR-06, FR-07, FR-08)  
> - **node-cron** — requires a process that stays alive 24/7 to detect absences at midnight (FR-07)  
>  
> Render provides a real always-on Node.js web service that supports both.

### Render Configuration (`render.yaml`)

```yaml
services:
  - type: web
    name: life-sport-api
    env: node
    region: frankfurt        # closest to Egypt
    buildCommand: cd server && npm install
    startCommand: cd server && npm start
    envVars:
      - key: NODE_ENV
        value: production
      - key: MONGODB_URI
        sync: false          # set in Render dashboard
      - key: JWT_SECRET
        sync: false
```

### Vercel Configuration (`client/vercel.json`)

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

---

## 5. Testing

| Technology | Purpose |
|---|---|
| Jest | Unit testing framework |
| Supertest | HTTP integration testing for Express routes |
| MongoDB Memory Server | In-memory MongoDB for isolated tests |
| React Testing Library | Frontend component testing |

---

## 6. OOP Architecture

The backend enforces strict **MVC + Service Layer** separation (NFR-06.1). No business logic lives in routes or controllers.

### Class Hierarchy

```
BaseService
├── AuthService          (login, JWT, lockout, password reset)
├── PatientService       (CRUD, QR generation, session limit config)
├── AttendanceService    (QR check-in, manual check-in, limit validation)
├── TreatmentService     (modality assignment, duration management)
├── CompanyService       (company CRUD, contract management)
├── ClinicalNoteService  (create, activate/deactivate, acknowledge)
├── DoctorVisitNoteService (create, mark read, acknowledge)
├── AlertService         (create absence/low-balance alerts, dismiss)
└── DashboardService     (today stats, billing summary, active alerts)

BaseController
├── AuthController
├── PatientController
├── AttendanceController
├── CompanyController
├── NoteController
├── AlertController
└── DashboardController
```

### BaseService Example

```js
// server/src/services/BaseService.js
class BaseService {
  throwError(statusCode, message) {
    const err = new Error(message);
    err.statusCode = statusCode;
    throw err;
  }

  paginate(query, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    return query.skip(skip).limit(limit);
  }
}

module.exports = BaseService;
```

### AttendanceService — limit enforcement example

```js
// server/src/services/AttendanceService.js
class AttendanceService extends BaseService {
  async checkIn(patientId, method, adminId = null) {
    const patient = await Patient.findById(patientId);
    if (!patient) this.throwError(404, 'Patient not found');
    if (patient.sessionBalance <= 0) this.throwError(400, 'Session balance is zero');

    await this._validateLimits(patient);   // enforces admin-defined limits

    const record = await AttendanceRecord.create({
      patient: patientId,
      method,                              // 'qr' | 'manual'
      auditAdminId: method === 'manual' ? adminId : null,
      timestamp: new Date()
    });

    patient.sessionBalance -= 1;
    if (patient.sessionBalance <= 2) {
      await AlertService.createLowBalanceAlert(patientId);
    }
    await patient.save();

    eventBus.emit('patient:checkin', { patientId, record });
    return record;
  }
}
```

---

## 7. Design Patterns

| Pattern | Where Applied | Why |
|---|---|---|
| **MVC** | Routes → Controller → Service → Model | Clean separation per NFR-06.1 |
| **Service Layer** | All business logic in Service classes | Controllers stay thin |
| **Singleton** | `db.js` (MongoDB connection), `eventBus.js` | One instance app-wide |
| **Observer** | `EventBus` emits events → Socket.IO pushes to dashboards | Decoupled real-time alerts |
| **Strategy** | `AttendanceService.checkIn(method)` — QR vs Manual same interface | Single entry point, different behaviours |
| **Middleware Chain** | `cors → helmet → json → sanitize → rateLimiter → auth → routes → errorHandler` | Security layers composable |
| **Factory** | `tests/factories/*.js` — generates valid test objects | Readable, maintainable tests |
| **Component Composition** | React: Pages ← Organisms ← Molecules ← Atoms | Reusable UI building blocks |

---

## 8. i18n — Bilingual AR/EN

```js
// client/src/i18n/index.js
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ar from './locales/ar.json';
import en from './locales/en.json';

i18n.use(initReactI18next).init({
  resources: { ar: { translation: ar }, en: { translation: en } },
  lng: 'ar',           // Arabic default
  fallbackLng: 'en',
  interpolation: { escapeValue: false }
});
```

The HTML `dir` attribute toggles automatically:

```js
document.documentElement.dir = i18n.language === 'ar' ? 'rtl' : 'ltr';
```

---

## 9. Environment Variables

```env
# server/.env.example

PORT=5000
NODE_ENV=development

MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/lifesport

JWT_SECRET=replace_with_long_random_string
JWT_EXPIRES_IN=8h

BCRYPT_ROUNDS=10

CRON_TIMEZONE=Africa/Cairo

# Optional SMS gateway
SMS_API_KEY=
SMS_SENDER_ID=LifeSport

CLIENT_URL=http://localhost:5173
```
