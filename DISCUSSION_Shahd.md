# Discussion Guide — Shahd

## 1. Overview

**Role:** Backend · Patient & Attendance

Shahd owns patient registration, QR/manual attendance, session balance updates, clinical proceed gates tied to check-in, and offline attendance API contracts. Her area delivers the core operational promise: every valid check-in records attendance, decrements balance safely, and returns accurate patient state.

## 2. Files Owned

- `server/src/models/Patient.js`
- `server/src/models/Attendance.js`
- `server/src/controllers/PatientController.js`
- `server/src/controllers/CheckinController.js`
- `server/src/controllers/ClinicalSessionController.js`
- `server/src/routes/patients.js`
- `server/src/routes/checkins.js`
- `server/src/services/PatientService.js`
- `server/src/services/CheckinService.js`
- `server/src/services/ClinicalSessionService.js`
- `client/src/services/patientService.js`
- `client/src/services/checkinService.js`
- `client/src/services/offlineQueue.js`
- `client/src/store/slices/patientSlice.js`
- `client/src/store/slices/checkinSlice.js`
- `server/tests/unit/services/PatientService.test.js`
- `server/tests/unit/services/CheckinService.test.js`
- `server/tests/unit/services/ClinicalSessionService.test.js`

## 3. Line-by-Line Walkthrough

Walkthroughs are organized by meaningful code blocks: imports/requires, constants/config/schema, functions/classes/components/routes/hooks, exports, and the reason each block exists. Line references point to the exact source locations to discuss in a viva.

### `server/src/models/Patient.js`
- Imports/requires: L1: `const mongoose = require('mongoose');`
- Schema/field blocks: L3: `const clinicalNoteSchema = new mongoose.Schema({`; L4: `body: {`; L8: `severity: {`; L13: `isActive: {`; L17: `createdBy: {`; L22: `deactivatedAt: {`; L26: `deactivatedBy: {`; L33: `const doctorVisitNoteSchema = new mongoose.Schema({`; L34: `body: {`; L38: `doctorType: {`; L42: `visitDate: {`; L46: `instructions: {`; L51: `acknowledged: {`; L55: `acknowledgedBy: {`; L60: `acknowledgedAt: {`; L64: `ackComment: {`; L69: `createdBy: {`; L76: `const patientSchema = new mongoose.Schema({`; L78: `name: {`; L82: `phone: {`; L89: `userId: {`; L96: `address: {`; L100: `age: {`; L104: `job: {`
- Exports: L217: `module.exports = mongoose.model('Patient', patientSchema);`
- Why it exists: defines persisted MongoDB shape and validation used by services/tests.

### `server/src/models/Attendance.js`
- Imports/requires: L1: `const mongoose = require('mongoose');`
- Schema/field blocks: L3: `const attendanceSchema = new mongoose.Schema({`; L4: `patientId: {`; L10: `timestamp: {`; L15: `method: {`; L20: `checkedInBy: {`; L25: `overrideReason: {`; L29: `priceAtCheckIn: {`; L34: `excusedAbsence: {`; L38: `dayKey: {`; L43: `acknowledgedClinicalNotes: [{`; L48: `timestamps: true`
- Exports: L58: `module.exports = mongoose.model('Attendance', attendanceSchema);`
- Why it exists: defines persisted MongoDB shape and validation used by services/tests.

### `server/src/controllers/PatientController.js`
- Imports/requires: L1: `const PatientService = require('../services/PatientService');`
- Main declarations/components/classes: L3: `class PatientController {`
- Exports: L91: `module.exports = new PatientController();`
- Why it exists: converts HTTP requests into service calls and formats status/JSON responses.

### `server/src/controllers/CheckinController.js`
- Imports/requires: L1: `const CheckinService = require('../services/CheckinService');`; L2: `const logger = require('../utils/logger');`
- Main declarations/components/classes: L4: `class CheckinController {`
- Exports: L60: `module.exports = new CheckinController();`
- Why it exists: converts HTTP requests into service calls and formats status/JSON responses.

### `server/src/controllers/ClinicalSessionController.js`
- Imports/requires: L1: `const ClinicalSessionService = require('../services/ClinicalSessionService');`
- Main declarations/components/classes: L6: `class ClinicalSessionController {`
- Exports: L76: `module.exports = new ClinicalSessionController();`
- Why it exists: converts HTTP requests into service calls and formats status/JSON responses.

### `server/src/routes/patients.js`
- Imports/requires: L1: `const express = require('express');`; L3: `const PatientController = require('../controllers/PatientController');`; L4: `const { authenticate } = require('../middleware/auth');`; L5: `const { guard } = require('../middleware/rbac');`
- Route definitions: L11: `router.get('/check-phone', guard(['admin', 'receptionist']), PatientController.checkDuplicatePhone.bind(PatientControlle`; L14: `router.post('/', guard(['admin', 'receptionist']), PatientController.createPatient.bind(PatientController));`; L15: `router.post('/force', guard(['admin', 'receptionist']), PatientController.createPatientForce.bind(PatientController));`; L16: `router.get('/', guard(['admin', 'receptionist', 'physio']), PatientController.listPatients.bind(PatientController));`; L17: `router.get('/:id', guard(['admin', 'receptionist', 'physio']), PatientController.getPatient.bind(PatientController));`; L18: `router.patch('/:id', guard(['admin', 'receptionist']), PatientController.updatePatient.bind(PatientController));`; L21: `router.patch('/:id/balance', guard(['admin', 'receptionist']), PatientController.updateBalance.bind(PatientController));`; L22: `router.patch('/:id/status', guard(['admin', 'receptionist']), PatientController.updateStatus.bind(PatientController));`
- Exports: L24: `module.exports = router;`
- Why it exists: maps URL/method/RBAC to controller handlers without business logic.

### `server/src/routes/checkins.js`
- Imports/requires: L1: `const express = require('express');`; L3: `const CheckinController = require('../controllers/CheckinController');`; L4: `const { authenticate } = require('../middleware/auth');`; L5: `const { guard } = require('../middleware/rbac');`
- Route definitions: L15: `router.get(`; L26: `router.post(`; L37: `router.post(`
- Exports: L43: `module.exports = router;`
- Why it exists: maps URL/method/RBAC to controller handlers without business logic.

### `server/src/services/PatientService.js`
- Imports/requires: L1: `const mongoose = require('mongoose');`; L2: `const QRCode = require('qrcode');`; L3: `const Patient = require('../models/Patient');`; L4: `const User = require('../models/User');`; L5: `const Attendance = require('../models/Attendance');`; L6: `const { normalizePhone } = require('../utils/phone');`; L191: `const eventBus = require('../events/eventBus');`
- Main declarations/components/classes: L8: `class PatientService {`; L127: `const history = historyRaw.map(ci => {`
- Exports: L229: `module.exports = new PatientService();`
- Why it exists: contains reusable business logic outside routes/controllers.

### `server/src/services/CheckinService.js`
- Imports/requires: L1: `const { formatInTimeZone } = require('date-fns-tz');`; L2: `const { startOfWeek, startOfMonth } = require('date-fns');`; L3: `const Patient = require('../models/Patient');`; L4: `const Attendance = require('../models/Attendance');`; L5: `const AuditLog = require('../models/AuditLog');`; L6: `const eventBus = require('../events/eventBus');`; L7: `const ClinicalSessionService = require('./ClinicalSessionService');`; L12: `const logger = require('../utils/logger');`; L128: `const mongoose = require('mongoose');`
- Main declarations/components/classes: L14: `class CheckinService {`; L248: `const history = attendances.map(ci => {`
- Exports: L319: `module.exports = new CheckinService();`
- Why it exists: contains reusable business logic outside routes/controllers.

### `server/src/services/ClinicalSessionService.js`
- Imports/requires: L1: `const Patient = require('../models/Patient');`; L2: `const Attendance = require('../models/Attendance');`
- Main declarations/components/classes: L7: `class ClinicalSessionService {`; L28: `const doctorVisitNotes = [...patient.doctorVisitNotes].sort((a, b) => b.visitDate - a.visitDate);`; L84: `const hasUnreadDoctorNotes = patient.doctorVisitNotes.some(n => !n.acknowledged);`
- Exports: L93: `module.exports = new ClinicalSessionService();`
- Why it exists: contains reusable business logic outside routes/controllers.

### `client/src/services/patientService.js`
- Imports/requires: L1: `import api from './api';`
- Exports: L2: `export const patientService = {`
- Why it exists: contains reusable business logic outside routes/controllers.

### `client/src/services/checkinService.js`
- Imports/requires: L1: `import api from './api';`; L2: `import offlineQueue from './offlineQueue';`
- Exports: L68: `export default checkinService;`
- Why it exists: contains reusable business logic outside routes/controllers.

### `client/src/services/offlineQueue.js`
- Imports/requires: L1: `import Dexie from 'dexie';`
- Main declarations/components/classes: L8: `class OfflineQueueService {`
- Exports: L89: `export default new OfflineQueueService();`
- Why it exists: contains reusable business logic outside routes/controllers.

### `client/src/store/slices/patientSlice.js`
- Imports/requires: L1: `import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';`; L2: `import { patientService } from '../../services/patientService';`
- Exports: L4: `export const fetchPatients = createAsyncThunk('patients/fetchAll', async (params, { rejectWithValue }) => {`; L9: `export const fetchPatient = createAsyncThunk('patients/fetchOne', async (id, { rejectWithValue }) => {`; L30: `export const { clearCurrent, clearError } = patientSlice.actions;`; L31: `export default patientSlice.reducer;`
- Why it exists: centralizes Redux state, async thunks, middleware, or RTK Query cache.

### `client/src/store/slices/checkinSlice.js`
- Imports/requires: L1: `import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';`; L2: `import checkinService from '../../services/checkinService';`; L3: `import offlineQueue from '../../services/offlineQueue';`
- Exports: L5: `export const performCheckin = createAsyncThunk(`; L16: `export const syncOfflineQueue = createAsyncThunk(`; L27: `export const fetchPendingCount = createAsyncThunk(`; L100: `export const { resetCheckin, clearError } = checkinSlice.actions;`; L101: `export default checkinSlice.reducer;`
- Why it exists: centralizes Redux state, async thunks, middleware, or RTK Query cache.

### `server/tests/unit/services/PatientService.test.js`
- Imports/requires: L1: `const Patient = require('../../../src/models/Patient');`; L2: `const User = require('../../../src/models/User');`; L3: `const Attendance = require('../../../src/models/Attendance');`; L4: `const AuditLog = require('../../../src/models/AuditLog');`; L5: `const mongoose = require('mongoose');`; L6: `const QRCode = require('qrcode');`; L7: `const eventBus = require('../../../src/events/eventBus');`; L16: `const PatientService = require('../../../src/services/PatientService');`
- Test cases/setup: L18: `describe('PatientService', () => {`; L23: `beforeEach(() => {`; L29: `describe('checkDuplicatePhone', () => {`; L30: `it('should return true if phone exists', async () => {`; L36: `it('should return false if phone does not exist', async () => {`; L43: `describe('createPatient', () => {`; L44: `it('should create a patient and generate QR code', async () => {`; L82: `describe('listPatients', () => {`; L83: `it('should filter patients by name or phone', async () => {`; L97: `describe('updateBalance', () => {`; L98: `it('should increment balance correctly (add)', async () => {`; L112: `describe('updateStatus', () => {`; L113: `it('should update patient status', async () => {`; L127: `describe('getPatientById', () => {`; L128: `it('should return formatted patient with history', async () => {`; L149: `it('should throw if not found', async () => {`; L159: `describe('updatePatient', () => {`; L160: `it('should update patient and format result', async () => {`
- Why it exists: contains reusable business logic outside routes/controllers.

### `server/tests/unit/services/CheckinService.test.js`
- Imports/requires: L1: `const CheckinService = require('../../../src/services/CheckinService');`; L2: `const Patient = require('../../../src/models/Patient');`; L3: `const Attendance = require('../../../src/models/Attendance');`; L4: `const AuditLog = require('../../../src/models/AuditLog');`; L5: `const eventBus = require('../../../src/events/eventBus');`; L6: `const ClinicalSessionService = require('../../../src/services/ClinicalSessionService');`; L7: `const mongoose = require('mongoose');`
- Test cases/setup: L15: `describe('CheckinService', () => {`; L20: `beforeEach(() => {`; L27: `describe('checkIn', () => {`; L28: `it('should successfully check in a patient with enough balance', async () => {`; L52: `it('should block check-in if balance is zero', async () => {`; L70: `it('should warn check-in if patient is on hold', async () => {`; L88: `it('should block check-in if clinical gate fails', async () => {`; L100: `it('should warn if daily limit reached', async () => {`; L116: `it('should allow override with audit logging', async () => {`; L133: `it('should persist the self-pay price on the attendance record at check-in time', async () => {`; L155: `it('should deduplicate rapid scans (within 5 seconds)', async () => {`; L167: `it('should throw error if patient not found', async () => {`; L174: `describe('getHistory', () => {`; L175: `it('should return paginated history with formatted fields', async () => {`; L202: `it('should handle today filter', async () => {`; L218: `describe('recordExcusedAbsence', () => {`; L219: `it('should create an excused absence without decrementing patient balance', async () => {`
- Why it exists: contains reusable business logic outside routes/controllers.

### `server/tests/unit/services/ClinicalSessionService.test.js`
- Imports/requires: L1: `const ClinicalSessionService = require('../../../src/services/ClinicalSessionService');`; L2: `const Patient = require('../../../src/models/Patient');`; L3: `const Attendance = require('../../../src/models/Attendance');`
- Test cases/setup: L8: `describe('ClinicalSessionService', () => {`; L11: `beforeEach(() => {`; L16: `describe('checkProceedGate', () => {`; L17: `it('should allow proceed if no unread doctor notes', async () => {`; L32: `it('should block proceed if there are unread doctor notes', async () => {`; L49: `describe('getClinicalSessionPayload', () => {`; L50: `it('should return notes sorted by severity', async () => {`; L68: `describe('acknowledgeClinicalNote', () => {`; L69: `it('should add note to acknowledged list', async () => {`; L84: `describe('acknowledgeDoctorNote', () => {`; L85: `it('should mark note as acknowledged', async () => {`
- Why it exists: contains reusable business logic outside routes/controllers.

## 4. Key Decisions

- Create User and Patient together in a Mongo transaction so portal auth and patient profile cannot drift.
- Generate QR data after transaction commit to keep database transactions short.
- Use atomic `$inc` with `sessionBalance: {$gt: 0}` to prevent negative balances under concurrent check-ins.
- Return warning states for limits/on-hold before override so reception acts intentionally.
- Store offline check-ins in IndexedDB so the clinic can continue during network outages.

## 5. How It Connects

Patient and check-in UI services call `/api/patients` and `/api/checkins`. Routes apply auth/RBAC, controllers call `PatientService`, `CheckinService`, and `ClinicalSessionService`, and those services read/write `Patient` and `Attendance`. Redux slices expose loading, current patient, warnings, queue counts, and history back to the UI.

## 6. Likely Discussion Questions

1. **How is duplicate phone handled?**
   - `PatientService.checkDuplicatePhone` normalizes phone input and checks `User`; create blocks duplicates unless force-create is requested.
2. **Why create a User for each Patient?**
   - Patients need portal login, so `Patient.userId` links profile data to auth identity from the start.
3. **How is double decrement prevented?**
   - `CheckinService` combines an in-memory per-patient lock, recent-attendance dedupe, and atomic `$inc`.
4. **What happens at zero balance?**
   - The service returns `blocked` with `zero_balance`; attendance is not created.
5. **Why store `dayKey`?**
   - It simplifies daily attendance and absence queries without recalculating timezone strings repeatedly.
6. **What is an override?**
   - A receptionist/admin reason submitted after warnings, stored with attendance/audit metadata.
7. **How does offline queue work?**
   - `offlineQueue.js` uses Dexie/IndexedDB and `checkinSlice` syncs queued items when connectivity returns.
8. **Why enrich history with revenue/modalities?**
   - The UI needs billing and treatment context without many extra requests.
9. **Where is clinical gating tied to check-in?**
   - `CheckinService` calls `ClinicalSessionService.checkProceedGate` before balance decrement.
10. **What tests prove this behavior?**
   - Patient, check-in, and clinical-session service tests assert registration, balance, warning, and gate behavior.
