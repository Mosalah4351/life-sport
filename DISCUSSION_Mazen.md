# Discussion Guide — Mazen

## 1. Overview

**Role:** Frontend · Physio & Patient Dashboards

Mazen owns physio and patient-facing dashboards, patient profile/clinical UI, dashboard API caching, patient portal read models, and the clinical API surface supporting these screens. His area turns attendance, notes, treatment programs, and portal data into clear views for physiotherapists and patients.

## 2. Files Owned

- `client/src/components/clinical/CheckinClinicalModal.jsx`
- `client/src/components/clinical/SessionClinicalSummary.jsx`
- `client/src/components/patients/ClinicalManagement.jsx`
- `client/src/pages/dashboard/AdminDashboard.jsx`
- `client/src/pages/dashboard/PhysioDashboard.jsx`
- `client/src/pages/patients/PatientProfilePage.jsx`
- `client/src/pages/patients/PatientRegistrationPage.jsx`
- `client/src/pages/patients/PatientsListPage.jsx`
- `client/src/pages/portal/PatientPortal.jsx`
- `client/src/services/clinicalService.js`
- `client/src/store/api/dashboardApi.js`
- `client/src/store/slices/clinicalSlice.js`
- `server/src/controllers/ClinicalController.js`
- `server/src/controllers/dashboardController.js`
- `server/src/controllers/patientPortalController.js`
- `server/src/routes/clinical.js`
- `server/src/routes/dashboardRoutes.js`
- `server/src/routes/patientPortalRoutes.js`
- `server/src/services/ClinicalService.js`
- `server/src/services/DashboardService.js`
- `server/src/services/PatientPortalService.js`
- `server/tests/unit/services/ClinicalService.test.js`
- `server/tests/unit/services/PatientPortalService.test.js`
- `server/tests/unit/ClinicalService.test.js`
- `server/tests/integration/clinical.routes.test.js`
- `server/tests/fixtures/patientClinicalFactory.js`

## 3. Line-by-Line Walkthrough

Walkthroughs are organized by meaningful code blocks: imports/requires, constants/config/schema, functions/classes/components/routes/hooks, exports, and the reason each block exists. Line references point to the exact source locations to discuss in a viva.

### `client/src/components/clinical/CheckinClinicalModal.jsx`
- Imports/requires: L1: `import React, { useState } from 'react';`; L2: `import { useTranslation } from 'react-i18next';`; L3: `import { useDispatch, useSelector } from 'react-redux';`; L4: `import {`; L11: `import Modal from '../atoms/Modal';`; L12: `import { AlertCircle, FileText, CheckCircle, Activity, ChevronRight } from 'lucide-react';`
- Main declarations/components/classes: L14: `const CheckinClinicalModal = ({ patientId }) => {`; L26: `const handleAcknowledge = async (noteId) => {`; L34: `const handleProceed = () => {`; L40: `const unreadDoctorNotes = sessionData.doctorVisitNotes?.filter(n => !n.acknowledged) || [];`
- React hooks/state blocks: L16: `const dispatch = useDispatch();`; L18: `const isOpen = useSelector(selectIsClinicalModalOpen);`; L19: `const sessionData = useSelector(selectClinicalSession);`; L20: `const canProceed = useSelector(selectCanProceed);`; L22: `const [isSubmitting, setIsSubmitting] = useState(false);`
- Exports: L165: `export default CheckinClinicalModal;`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/components/clinical/SessionClinicalSummary.jsx`
- Imports/requires: L1: `import React from 'react';`; L2: `import { useTranslation } from 'react-i18next';`; L3: `import { useSelector } from 'react-redux';`; L4: `import { selectClinicalSession } from '../../store/slices/clinicalSlice';`; L5: `import { AlertCircle, FileText, CheckCircle, Activity } from 'lucide-react';`
- Main declarations/components/classes: L7: `const SessionClinicalSummary = () => {`
- React hooks/state blocks: L9: `const sessionData = useSelector(selectClinicalSession);`
- Exports: L84: `export default SessionClinicalSummary;`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/components/patients/ClinicalManagement.jsx`
- Imports/requires: L1: `import React, { useState } from 'react';`; L2: `import { useTranslation } from 'react-i18next';`; L3: `import Button from '../atoms/Button';`; L4: `import Badge from '../atoms/Badge';`; L5: `import clinicalService from '../../services/clinicalService';`
- Main declarations/components/classes: L11: `const ClinicalManagement = ({ patient, onUpdate }) => {`; L28: `const handleAddNote = async (e) => {`; L47: `const handleAddDoctorVisit = async (e) => {`; L70: `const handleUpdateProgram = async () => {`; L83: `const addProgramRow = () => {`; L87: `const updateProgramRow = (index, field, value) => {`; L93: `const getSeverityBadge = (severity) => {`
- React hooks/state blocks: L13: `const [loading, setLoading] = useState(false);`; L16: `const [showNoteForm, setShowNoteForm] = useState(false);`; L17: `const [noteBody, setNoteBody] = useState('');`; L18: `const [noteSeverity, setNoteSeverity] = useState('info');`; L20: `const [showDoctorForm, setShowDoctorForm] = useState(false);`; L21: `const [doctorBody, setDoctorBody] = useState('');`; L22: `const [doctorType, setDoctorType] = useState('');`; L23: `const [doctorInstructions, setDoctorInstructions] = useState('');`; L25: `const [isEditingProgram, setIsEditingProgram] = useState(false);`; L26: `const [programRows, setProgramRows] = useState(patient.treatmentProgram || []);`
- Exports: L324: `export default ClinicalManagement;`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/pages/dashboard/AdminDashboard.jsx`
- Imports/requires: L1: `import React from 'react';`; L2: `import { useTranslation } from 'react-i18next';`; L3: `import { useGetAdminDashboardQuery } from '../../store/api/dashboardApi';`; L4: `import {`; L15: `import { useNavigate } from 'react-router-dom';`; L16: `import { SkeletonCard, SkeletonListItem } from '../../components/atoms/Skeleton';`
- Main declarations/components/classes: L18: `const AdminDashboard = () => {`; L296: `const StatCard = React.memo(({ icon, title, value, trend, color }) => {`; L324: `const ActivityItem = React.memo(({ checkin, isRTL, i18n, t, navigate }) => (`; L363: `const AlertItem = React.memo(({ alert, t, navigate, i18n }) => (`
- Exports: L381: `export default AdminDashboard;`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/pages/dashboard/PhysioDashboard.jsx`
- Imports/requires: L1: `import React from 'react';`; L2: `import { useTranslation } from 'react-i18next';`; L3: `import { useGetPhysioDashboardQuery } from '../../store/api/dashboardApi';`; L4: `import {`; L13: `import { useNavigate } from 'react-router-dom';`; L14: `import { SkeletonCard, SkeletonListItem } from '../../components/atoms/Skeleton';`
- Main declarations/components/classes: L16: `const PhysioDashboard = () => {`; L153: `const StatCard = React.memo(({ icon, title, value, color }) => {`; L174: `const QueueItem = React.memo(({ checkin, isRTL, i18n, t, navigate }) => (`; L218: `const AlertItem = React.memo(({ alert, t, navigate, i18n }) => (`
- Exports: L240: `export default PhysioDashboard;`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/pages/patients/PatientProfilePage.jsx`
- Imports/requires: L1: `import { useEffect, useState, useCallback } from 'react';`; L2: `import { useParams } from 'react-router-dom';`; L3: `import { useDispatch, useSelector } from 'react-redux';`; L4: `import { useTranslation } from 'react-i18next';`; L5: `import { fetchPatient, clearCurrent } from '../../store/slices/patientSlice';`; L6: `import { patientService } from '../../services/patientService';`; L7: `import Badge from '../../components/atoms/Badge';`; L8: `import Button from '../../components/atoms/Button';`; L9: `import Modal from '../../components/atoms/Modal';`; L10: `import Spinner from '../../components/atoms/Spinner';`; L11: `import BackButton from '../../components/atoms/BackButton';`; L12: `import ClinicalManagement from '../../components/patients/ClinicalManagement';`
- Main declarations/components/classes: L55: `const handleBalanceSubmit = async () => {`; L69: `const handleStatusChange = async (e) => {`; L74: `const startEditSchedule = useCallback(() => {`; L79: `const handleSaveSchedule = async () => {`; L90: `const startEditLimits = useCallback(() => {`; L99: `const handleSaveLimits = async () => {`; L114: `const startEditSelfPay = useCallback(() => {`; L119: `const handleSaveSelfPay = async () => {`; L317: `const dayObj = SCHEDULE_DAYS.find(dd => dd.value === d);`
- React hooks/state blocks: L29: `const dispatch = useDispatch();`; L30: `const { current: patient, loading } = useSelector(s => s.patients);`; L31: `const { user } = useSelector(s => s.auth);`; L35: `const [balanceModal, setBalanceModal] = useState(false);`; L36: `const [balanceAmount, setBalanceAmount] = useState('');`; L37: `const [balanceMode, setBalanceMode] = useState('add');`; L38: `const [balanceLoading, setBalanceLoading] = useState(false);`; L40: `const [editingSchedule, setEditingSchedule] = useState(false);`; L41: `const [scheduleDraft, setScheduleDraft] = useState([]);`; L42: `const [limitsDraft, setLimitsDraft] = useState({});`; L43: `const [selfPayDraft, setSelfPayDraft] = useState('');`; L44: `const [savingSchedule, setSavingSchedule] = useState(false);`; L45: `const [editingLimits, setEditingLimits] = useState(false);`; L46: `const [savingLimits, setSavingLimits] = useState(false);`; L47: `const [editingSelfPay, setEditingSelfPay] = useState(false);`; L48: `const [savingSelfPay, setSavingSelfPay] = useState(false);`; L50: `useEffect(() => {`
- Exports: L26: `export default function PatientProfilePage() {`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/pages/patients/PatientRegistrationPage.jsx`
- Imports/requires: L1: `import { useState, useEffect } from 'react';`; L2: `import { useNavigate } from 'react-router-dom';`; L3: `import { useTranslation } from 'react-i18next';`; L4: `import { useForm, Controller } from 'react-hook-form';`; L5: `import Input from '../../components/atoms/Input';`; L6: `import Button from '../../components/atoms/Button';`; L7: `import BackButton from '../../components/atoms/BackButton';`; L8: `import { patientService } from '../../services/patientService';`; L9: `import { companyService } from '../../services/companyService';`
- Main declarations/components/classes: L43: `const onSubmit = async (data, force = false) => {`; L60: `const SectionTitle = ({ label }) => (`
- React hooks/state blocks: L16: `const { control, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm();`; L18: `const [companies, setCompanies] = useState([]);`; L19: `const [contracts, setContracts] = useState([]);`; L20: `const [loadingContracts, setLoadingContracts] = useState(false);`; L21: `const [duplicateWarning, setDuplicateWarning] = useState(false);`; L22: `const [submitError, setSubmitError] = useState('');`; L27: `useEffect(() => {`; L32: `useEffect(() => {`
- Exports: L13: `export default function PatientRegistrationPage() {`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/pages/patients/PatientsListPage.jsx`
- Imports/requires: L1: `import { useEffect, useState, useCallback } from 'react';`; L2: `import { useNavigate } from 'react-router-dom';`; L3: `import { useTranslation } from 'react-i18next';`; L4: `import { useSelector } from 'react-redux';`; L5: `import { Search, X, ChevronLeft, ChevronRight } from 'lucide-react';`; L6: `import { patientService } from '../../services/patientService';`; L7: `import Button from '../../components/atoms/Button';`; L8: `import Badge from '../../components/atoms/Badge';`; L9: `import Spinner from '../../components/atoms/Spinner';`; L10: `import BackButton from '../../components/atoms/BackButton';`
- Main declarations/components/classes: L31: `const timer = setTimeout(() => {`; L38: `const loadPatients = useCallback(async () => {`
- React hooks/state blocks: L17: `const { user } = useSelector(s => s.auth);`; L20: `const [patients, setPatients] = useState([]);`; L21: `const [loading, setLoading] = useState(true);`; L22: `const [search, setSearch] = useState('');`; L23: `const [debouncedSearch, setDebouncedSearch] = useState('');`; L24: `const [page, setPage] = useState(1);`; L25: `const [total, setTotal] = useState(0);`; L30: `useEffect(() => {`; L59: `useEffect(() => { loadPatients(); }, [loadPatients]);`
- Exports: L14: `export default function PatientsListPage() {`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/pages/portal/PatientPortal.jsx`
- Imports/requires: L1: `import React, { useState, useMemo } from 'react';`; L2: `import { useTranslation } from 'react-i18next';`; L3: `import { useGetPortalDataQuery } from '../../store/api/dashboardApi';`; L4: `import {`; L16: `import ChangePasswordModal from '../../components/atoms/ChangePasswordModal';`
- Main declarations/components/classes: L20: `const PatientPortal = () => {`; L28: `const sessionsThisMonth = useMemo(() => {`; L354: `const NavIcon = ({ icon, label, active, onClick }) => (`
- React hooks/state blocks: L22: `const [activeTab, setActiveTab] = useState('history'); // 'history' | 'schedule' | 'qr' | 'notes'`; L23: `const [showChangePw, setShowChangePw] = useState(false);`; L28: `const sessionsThisMonth = useMemo(() => {`
- Exports: L366: `export default PatientPortal;`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/services/clinicalService.js`
- Imports/requires: L1: `import api from './api';`
- Exports: L72: `export default clinicalService;`
- Why it exists: contains reusable business logic outside routes/controllers.

### `client/src/store/api/dashboardApi.js`
- Imports/requires: L1: `import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';`; L2: `import { getSocket } from '../../services/socket';`
- Main declarations/components/classes: L5: `const setupRealtimeDashboard = async (arg, { updateCachedData, cacheDataLoaded, cacheEntryRemoved, getState }, role = 'a`; L14: `const handleCheckIn = (data) => {`; L23: `const handleAlert = (data) => {`; L36: `const handleBalanceUpdate = (data) => {`
- Exports: L70: `export const dashboardApi = createApi({`; L109: `export const {`
- Why it exists: centralizes Redux state, async thunks, middleware, or RTK Query cache.

### `client/src/store/slices/clinicalSlice.js`
- Imports/requires: L1: `import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';`; L2: `import clinicalService from '../../services/clinicalService';`
- Main declarations/components/classes: L102: `const unreadDoctorNotes = action.payload.doctorVisitNotes?.filter(note => !note.acknowledged) || [];`; L124: `const note = state.sessionPayload.doctorVisitNotes.find(n => n._id === noteId);`; L131: `const unreadDoctorNotes = state.sessionPayload?.doctorVisitNotes?.filter(n => !n.acknowledged) || [];`
- Exports: L5: `export const fetchClinicalSession = createAsyncThunk(`; L16: `export const checkProceedGate = createAsyncThunk(`; L27: `export const acknowledgeDoctorNote = createAsyncThunk(`; L39: `export const acknowledgeClinicalNote = createAsyncThunk(`; L145: `export const { openModal, closeModal, resetClinicalSession } = clinicalSlice.actions;`; L148: `export const selectClinicalSession = (state) => state.clinical.sessionPayload;`; L149: `export const selectIsClinicalModalOpen = (state) => state.clinical.isModalOpen;`; L150: `export const selectCanProceed = (state) => state.clinical.canProceed;`; L151: `export const selectAcknowledgedDoctorNotes = (state) => state.clinical.acknowledgedDoctorNotes;`; L152: `export const selectAcknowledgedClinicalNotes = (state) => state.clinical.acknowledgedClinicalNotes;`; L154: `export default clinicalSlice.reducer;`
- Why it exists: centralizes Redux state, async thunks, middleware, or RTK Query cache.

### `server/src/controllers/ClinicalController.js`
- Imports/requires: L1: `const ClinicalService = require('../services/ClinicalService');`
- Main declarations/components/classes: L6: `class ClinicalController {`
- Exports: L64: `module.exports = new ClinicalController();`
- Why it exists: converts HTTP requests into service calls and formats status/JSON responses.

### `server/src/controllers/dashboardController.js`
- Imports/requires: L1: `const DashboardService = require('../services/DashboardService');`
- Why it exists: converts HTTP requests into service calls and formats status/JSON responses.

### `server/src/controllers/patientPortalController.js`
- Imports/requires: L1: `const PatientPortalService = require('../services/PatientPortalService');`
- Why it exists: converts HTTP requests into service calls and formats status/JSON responses.

### `server/src/routes/clinical.js`
- Imports/requires: L1: `const express = require('express');`; L3: `const ClinicalController = require('../controllers/ClinicalController');`; L4: `const ClinicalSessionController = require('../controllers/ClinicalSessionController');`; L5: `const { authenticate } = require('../middleware/auth');`; L6: `const { guard } = require('../middleware/rbac');`
- Route definitions: L16: `router.get('/:id/session', ClinicalSessionController.getSessionPayload.bind(ClinicalSessionController));`; L22: `router.post('/:id/doctor-notes/:noteId/ack', ClinicalSessionController.acknowledgeDoctorNote.bind(ClinicalSessionControl`; L28: `router.post('/attendances/:attendanceId/clinical-notes/ack', ClinicalSessionController.acknowledgeClinicalNote.bind(Clin`; L34: `router.get('/:id/proceed-gate', ClinicalSessionController.checkProceedGate.bind(ClinicalSessionController));`; L40: `router.post('/:id/notes', ClinicalController.addClinicalNote.bind(ClinicalController));`; L46: `router.delete('/:id/notes/:noteId', ClinicalController.deactivateClinicalNote.bind(ClinicalController));`; L52: `router.post('/:id/doctor-visits', ClinicalController.addDoctorVisitNote.bind(ClinicalController));`; L58: `router.put('/:id/treatment', ClinicalController.updateTreatmentProgram.bind(ClinicalController));`
- Exports: L60: `module.exports = router;`
- Why it exists: maps URL/method/RBAC to controller handlers without business logic.

### `server/src/routes/dashboardRoutes.js`
- Imports/requires: L1: `const express = require('express');`; L3: `const dashboardController = require('../controllers/dashboardController');`; L4: `const { authenticate } = require('../middleware/auth');`; L5: `const { guard } = require('../middleware/rbac');`
- Route definitions: L8: `router.get('/', authenticate, guard(['admin', 'receptionist']), dashboardController.getAdminDashboard);`; L11: `router.get('/physio', authenticate, guard(['admin', 'physio']), dashboardController.getPhysioDashboard);`
- Exports: L13: `module.exports = router;`
- Why it exists: maps URL/method/RBAC to controller handlers without business logic.

### `server/src/routes/patientPortalRoutes.js`
- Imports/requires: L1: `const express = require('express');`; L3: `const patientPortalController = require('../controllers/patientPortalController');`; L4: `const { authenticate } = require('../middleware/auth');`; L5: `const { guard } = require('../middleware/rbac');`
- Route definitions: L8: `router.get('/me', authenticate, guard(['patient']), patientPortalController.getPortalData);`
- Exports: L10: `module.exports = router;`
- Why it exists: maps URL/method/RBAC to controller handlers without business logic.

### `server/src/services/ClinicalService.js`
- Imports/requires: L1: `const Patient = require('../models/Patient');`
- Main declarations/components/classes: L6: `class ClinicalService {`
- Exports: L74: `module.exports = new ClinicalService();`
- Why it exists: contains reusable business logic outside routes/controllers.

### `server/src/services/DashboardService.js`
- Imports/requires: L1: `const Attendance = require('../models/Attendance');`; L2: `const Alert = require('../models/Alert');`; L3: `const Patient = require('../models/Patient');`; L4: `const Company = require('../models/Company');`; L5: `const { startOfDay, endOfDay, startOfMonth, endOfMonth, startOfWeek, endOfWeek } = require('date-fns');`; L6: `const { toDate } = require('date-fns-tz');`
- Main declarations/components/classes: L10: `class DashboardService {`
- Exports: L214: `module.exports = new DashboardService();`
- Why it exists: contains reusable business logic outside routes/controllers.

### `server/src/services/PatientPortalService.js`
- Imports/requires: L1: `const Patient = require('../models/Patient');`; L2: `const Attendance = require('../models/Attendance');`
- Main declarations/components/classes: L4: `class PatientPortalService {`
- Exports: L49: `module.exports = new PatientPortalService();`
- Why it exists: contains reusable business logic outside routes/controllers.

### `server/tests/unit/services/ClinicalService.test.js`
- Imports/requires: L1: `const ClinicalService = require('../../../src/services/ClinicalService');`; L2: `const Patient = require('../../../src/models/Patient');`
- Test cases/setup: L6: `describe('ClinicalService', () => {`; L9: `beforeEach(() => {`; L14: `describe('addClinicalNote', () => {`; L15: `it('should add a clinical note', async () => {`; L33: `describe('addDoctorVisitNote', () => {`; L34: `it('should add a doctor visit note', async () => {`; L52: `describe('deactivateClinicalNote', () => {`; L53: `it('should deactivate a note', async () => {`; L67: `describe('updateTreatmentProgram', () => {`; L68: `it('should replace treatment program', async () => {`
- Why it exists: contains reusable business logic outside routes/controllers.

### `server/tests/unit/services/PatientPortalService.test.js`
- Imports/requires: L1: `const PatientPortalService = require('../../../src/services/PatientPortalService');`; L2: `const Patient = require('../../../src/models/Patient');`; L3: `const Attendance = require('../../../src/models/Attendance');`
- Test cases/setup: L8: `describe('PatientPortalService', () => {`; L9: `beforeEach(() => {`; L13: `it('should query portal data by authenticated user id, not phone number', async () => {`; L43: `it('should block portal access when the linked patient is not active', async () => {`
- Why it exists: contains reusable business logic outside routes/controllers.

### `server/tests/unit/ClinicalService.test.js`
- Imports/requires: L1: `const mongoose = require('mongoose');`; L2: `const { MongoMemoryServer } = require('mongodb-memory-server');`; L3: `const ClinicalService = require('../../src/services/ClinicalService');`; L4: `const Patient = require('../../src/models/Patient');`; L5: `const patientClinicalFactory = require('../fixtures/patientClinicalFactory');`
- Test cases/setup: L11: `beforeAll(async () => {`; L24: `beforeEach(async () => {`; L28: `describe('ClinicalService Unit Tests', () => {`; L31: `beforeEach(async () => {`; L40: `describe('Clinical Notes (CLN-01, CLN-04)', () => {`; L41: `it('should add a clinical note to a patient', async () => {`; L55: `it('should deactivate a clinical note', async () => {`; L70: `describe('Doctor Visit Notes (DOC-01)', () => {`; L71: `it('should add a doctor visit note', async () => {`; L85: `describe('Treatment Program (TRT-01, TRT-02, D-14..D-17)', () => {`; L86: `it('should replace the treatment program', async () => {`; L99: `it('should reject non-integer duration for active treatment rows', async () => {`; L108: `it('should reject missing duration for active treatment rows', async () => {`; L117: `it('should reject modalities outside the allowed treatment card list', async () => {`

### `server/tests/integration/clinical.routes.test.js`
- Imports/requires: L1: `const request = require('supertest');`; L2: `const mongoose = require('mongoose');`; L3: `const { MongoMemoryServer } = require('mongodb-memory-server');`; L4: `const app = require('../../src/app');`; L5: `const Patient = require('../../src/models/Patient');`; L6: `const Attendance = require('../../src/models/Attendance');`; L7: `const User = require('../../src/models/User');`; L8: `const { generateAccessToken } = require('../../src/utils/jwt');`; L9: `const patientClinicalFactory = require('../fixtures/patientClinicalFactory');`
- Test cases/setup: L17: `beforeAll(async () => {`; L39: `describe('Clinical Session Integration Tests', () => {`; L42: `beforeEach(async () => {`; L64: `describe('GET /api/clinical/:id/session', () => {`; L65: `it('should return aggregated payload with correct sorting', async () => {`; L82: `describe('Doctor Note Acknowledgment & Proceed Gate', () => {`; L83: `it('should block proceed if unread doctor notes exist', async () => {`; L93: `it('should allow proceed after acknowledging doctor note', async () => {`; L114: `describe('Clinical Note Acknowledgment (Session Scoped)', () => {`; L115: `it('should persist clinical ack on attendance record', async () => {`

### `server/tests/fixtures/patientClinicalFactory.js`
- Imports/requires: L1: `const mongoose = require('mongoose');`
- Exports: L82: `module.exports = patientClinicalFactory;`

## 4. Key Decisions

- Use RTK Query for dashboard/portal data because dashboards need cached reads plus live cache updates.
- Keep clinical notes, doctor notes, and treatment programs embedded in patient records for simple small-clinic retrieval.
- Block check-in progression on unread doctor notes so physiotherapists cannot miss critical instructions.
- Separate patient portal data from admin patient APIs so patients only receive read-only, self-scoped information.
- Use explicit clinical Redux state for modal acknowledgement and proceed gating.

## 5. How It Connects

Mazen’s pages use `dashboardApi`, `clinicalService`, and `clinicalSlice`. Backend clinical/dashboard/portal routes call services that read `Patient`, `Attendance`, alerts, and billing data. `CheckinPage` opens clinical modals when data exists, and dashboards update cached data through Socket.IO events wired into RTK Query.

## 6. Likely Discussion Questions

1. **Why RTK Query for dashboards?**
   - It provides generated hooks, auth headers, cache tags, loading/error state, and lifecycle hooks for real-time updates.
2. **Admin vs physio dashboard?**
   - Admin includes business metrics like refill queue/billing/revenue; physio focuses on today check-ins and clinical alerts.
3. **How is portal protected?**
   - Patient portal routes require auth plus patient role and service lookup by logged-in user ID.
4. **Why read-only portal?**
   - Patients should see balance, QR, schedule, notes, treatment, and history without modifying clinic data.
5. **How are doctor notes acknowledged?**
   - Clinical routes call `ClinicalSessionService` to mark notes with actor/time/comment metadata.
6. **Why show clinical data at check-in?**
   - That is when therapist/reception needs critical notes before treatment proceeds.
7. **How does patient profile refresh after clinical changes?**
   - `ClinicalManagement` calls APIs and then invokes `onUpdate` so the parent reloads data.
8. **Why use `useMemo` in portal?**
   - It derives last-30-day session count only when attendance history changes.
9. **What tests cover clinical behavior?**
   - Unit/integration tests cover clinical service operations and protected clinical routes.
10. **How do dashboards get live updates?**
   - `dashboardApi` subscribes to socket events and mutates cached check-in/alert/balance data.
