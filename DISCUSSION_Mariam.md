# Discussion Guide — Mariam

## 1. Overview

**Role:** Backend · Alerts & Company Contracts

Mariam owns alerts, company billing contracts, absence detection, SMS notification logic, and real-time alert delivery. Her work turns operational events into visible warnings and keeps company contract pricing auditable for billing.

## 2. Files Owned

- `server/src/models/Alert.js`
- `server/src/models/Company.js`
- `server/src/models/Contract.js`
- `server/src/controllers/AlertController.js`
- `server/src/controllers/CompanyController.js`
- `server/src/routes/alerts.js`
- `server/src/routes/companies.js`
- `server/src/services/AlertService.js`
- `server/src/services/CompanyService.js`
- `server/src/services/AbsenceService.js`
- `server/src/services/SmsService.js`
- `server/src/events/alertHandler.js`
- `server/src/events/eventBus.js`
- `server/src/events/socketBridge.js`
- `server/src/jobs/absenceDetection.js`
- `client/src/components/atoms/AlertBadge.jsx`
- `client/src/components/molecules/AlertToast.jsx`
- `client/src/components/organisms/AlertContainer.jsx`
- `client/src/components/organisms/AlertPopover.jsx`
- `client/src/services/companyService.js`
- `client/src/services/socket.js`
- `client/src/store/slices/alertSlice.js`
- `client/src/store/middleware/socketMiddleware.js`
- `server/tests/unit/services/AbsenceService.test.js`
- `server/tests/unit/services/AlertService.test.js`
- `server/tests/unit/services/CompanyService.test.js`
- `server/tests/unit/services/SmsService.test.js`

## 3. Line-by-Line Walkthrough

Walkthroughs are organized by meaningful code blocks: imports/requires, constants/config/schema, functions/classes/components/routes/hooks, exports, and the reason each block exists. Line references point to the exact source locations to discuss in a viva.

### `server/src/models/Alert.js`
- Imports/requires: L1: `const mongoose = require('mongoose');`
- Schema/field blocks: L3: `const alertSchema = new mongoose.Schema({`; L4: `type: {`; L10: `patientId: {`; L16: `severity: {`; L21: `message: { type: String, required: true },`; L22: `messageAr: { type: String, default: null }, // Arabic translation`; L23: `status: {`; L28: `resolvedAt: { type: Date, default: null },`; L29: `resolvedBy: {`; L34: `resolutionAction: {`; L39: `metadata: {`
- Exports: L50: `module.exports = mongoose.model('Alert', alertSchema);`
- Why it exists: defines persisted MongoDB shape and validation used by services/tests.

### `server/src/models/Company.js`
- Imports/requires: L1: `const mongoose = require('mongoose');`
- Schema/field blocks: L3: `const companySchema = new mongoose.Schema({`; L4: `name: {`; L9: `contactPerson: {`; L14: `active: {`; L19: `timestamps: true`
- Exports: L22: `module.exports = mongoose.model('Company', companySchema);`
- Why it exists: defines persisted MongoDB shape and validation used by services/tests.

### `server/src/models/Contract.js`
- Imports/requires: L1: `const mongoose = require('mongoose');`
- Schema/field blocks: L3: `const contractSchema = new mongoose.Schema({`; L4: `companyId: {`; L9: `packageSize: {`; L14: `pricePerSession: {`; L19: `active: {`; L24: `timestamps: true`
- Exports: L30: `module.exports = mongoose.model('Contract', contractSchema);`
- Why it exists: defines persisted MongoDB shape and validation used by services/tests.

### `server/src/controllers/AlertController.js`
- Imports/requires: L1: `const AlertService = require('../services/AlertService');`; L2: `const logger = require('../utils/logger');`
- Main declarations/components/classes: L4: `class AlertController {`
- Exports: L44: `module.exports = new AlertController();`
- Why it exists: converts HTTP requests into service calls and formats status/JSON responses.

### `server/src/controllers/CompanyController.js`
- Imports/requires: L1: `const CompanyService = require('../services/CompanyService');`
- Main declarations/components/classes: L3: `class CompanyController {`
- Exports: L75: `module.exports = new CompanyController();`
- Why it exists: converts HTTP requests into service calls and formats status/JSON responses.

### `server/src/routes/alerts.js`
- Imports/requires: L1: `const express = require('express');`; L3: `const AlertController = require('../controllers/AlertController');`; L4: `const { authenticate } = require('../middleware/auth');`; L5: `const { guard } = require('../middleware/rbac');`
- Route definitions: L10: `router.get('/', AlertController.getAlerts);`; L11: `router.put('/:id/acknowledge', AlertController.acknowledgeAlert);`; L12: `router.put('/:id/resolve', AlertController.resolveAlert);`
- Exports: L14: `module.exports = router;`
- Why it exists: maps URL/method/RBAC to controller handlers without business logic.

### `server/src/routes/companies.js`
- Imports/requires: L1: `const express = require('express');`; L3: `const CompanyController = require('../controllers/CompanyController');`; L4: `const { authenticate } = require('../middleware/auth');`; L5: `const { guard } = require('../middleware/rbac');`
- Route definitions: L10: `router.post('/', guard(['admin']), CompanyController.createCompany.bind(CompanyController));`; L11: `router.get('/', guard(['admin', 'receptionist']), CompanyController.listCompanies.bind(CompanyController));`; L12: `router.get('/:id', guard(['admin', 'receptionist']), CompanyController.getCompany.bind(CompanyController));`; L13: `router.patch('/:id', guard(['admin']), CompanyController.updateCompany.bind(CompanyController));`; L16: `router.post('/:id/contracts', guard(['admin']), CompanyController.createContract.bind(CompanyController));`; L17: `router.get('/:id/contracts', guard(['admin', 'receptionist']), CompanyController.listContracts.bind(CompanyController));`; L18: `router.patch('/:id/contracts/:contractId', guard(['admin']), CompanyController.deactivateContract.bind(CompanyController`
- Exports: L20: `module.exports = router;`
- Why it exists: maps URL/method/RBAC to controller handlers without business logic.

### `server/src/services/AlertService.js`
- Imports/requires: L1: `const Alert = require('../models/Alert');`; L9: `const mongoose = require('mongoose');`
- Main declarations/components/classes: L3: `class AlertService {`
- Exports: L76: `module.exports = new AlertService();`
- Why it exists: contains reusable business logic outside routes/controllers.

### `server/src/services/CompanyService.js`
- Imports/requires: L1: `const Company = require('../models/Company');`; L2: `const Contract = require('../models/Contract');`
- Main declarations/components/classes: L4: `class CompanyService {`; L21: `const result = await Promise.all(companies.map(async (company) => {`
- Exports: L87: `module.exports = new CompanyService();`
- Why it exists: contains reusable business logic outside routes/controllers.

### `server/src/services/AbsenceService.js`
- Imports/requires: L1: `const { format, subDays, isBefore } = require('date-fns');`; L2: `const Patient = require('../models/Patient');`; L3: `const Attendance = require('../models/Attendance');`; L4: `const AlertService = require('./AlertService');`; L5: `const SmsService = require('./SmsService');`; L6: `const eventBus = require('../events/eventBus');`; L8: `const logger = require('../utils/logger');`
- Main declarations/components/classes: L10: `class AbsenceService {`
- Exports: L127: `module.exports = new AbsenceService();`
- Why it exists: contains reusable business logic outside routes/controllers.

### `server/src/services/SmsService.js`
- Imports/requires: L1: `const twilio = require('twilio');`; L2: `const logger = require('../utils/logger');`
- Main declarations/components/classes: L4: `class SmsService {`
- Exports: L56: `module.exports = new SmsService();`
- Why it exists: contains reusable business logic outside routes/controllers.

### `server/src/events/alertHandler.js`
- Imports/requires: L1: `const eventBus = require('./eventBus');`; L2: `const AlertService = require('../services/AlertService');`; L3: `const logger = require('../utils/logger');`
- Main declarations/components/classes: L10: `function initAlertHandler() {`
- Exports: L59: `module.exports = initAlertHandler;`

### `server/src/events/eventBus.js`
- Imports/requires: L1: `const { EventEmitter } = require('events');`; L2: `const logger = require('../utils/logger');`
- Exports: L10: `module.exports = eventBus;`

### `server/src/events/socketBridge.js`
- Imports/requires: L1: `const eventBus = require('./eventBus');`
- Exports: L3: `module.exports = function initSocketBridge(io) {`

### `server/src/jobs/absenceDetection.js`
- Imports/requires: L1: `const cron = require('node-cron');`; L2: `const AbsenceService = require('../services/AbsenceService');`; L3: `const logger = require('../utils/logger');`
- Main declarations/components/classes: L5: `function initAbsenceDetection() {`
- Exports: L20: `module.exports = initAbsenceDetection;`

### `client/src/components/atoms/AlertBadge.jsx`
- Imports/requires: L1: `import React from 'react';`
- Main declarations/components/classes: L3: `const AlertBadge = ({ count }) => {`
- Exports: L12: `export default AlertBadge;`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/components/molecules/AlertToast.jsx`
- Imports/requires: L1: `import React from 'react';`; L2: `import { motion } from 'framer-motion';`; L3: `import { AlertCircle, Info, AlertTriangle, UserMinus } from 'lucide-react';`; L4: `import { useDispatch } from 'react-redux';`; L5: `import { useTranslation } from 'react-i18next';`; L6: `import { acknowledgeAlert } from '../../store/slices/alertSlice';`
- Main declarations/components/classes: L8: `const AlertToast = ({ alert }) => {`; L12: `const handleAcknowledge = () => {`; L16: `const getSeverityClasses = (severity) => {`; L28: `const getIcon = (type, severity) => {`
- React hooks/state blocks: L10: `const dispatch = useDispatch();`
- Exports: L71: `export default AlertToast;`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/components/organisms/AlertContainer.jsx`
- Imports/requires: L1: `import React from 'react';`; L2: `import { useSelector } from 'react-redux';`; L3: `import { AnimatePresence } from 'framer-motion';`; L4: `import AlertToast from '../molecules/AlertToast';`
- Main declarations/components/classes: L6: `const AlertContainer = () => {`; L7: `const alerts = useSelector((state) => state.alerts.items);`; L10: `const activeAlerts = alerts.filter(a => a.status === 'active');`
- React hooks/state blocks: L7: `const alerts = useSelector((state) => state.alerts.items);`
- Exports: L26: `export default AlertContainer;`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/components/organisms/AlertPopover.jsx`
- Imports/requires: L1: `import React, { useRef, useEffect } from 'react';`; L2: `import { useSelector, useDispatch } from 'react-redux';`; L3: `import { useTranslation } from 'react-i18next';`; L4: `import { formatDistanceToNow } from 'date-fns';`; L5: `import { ar, enUS } from 'date-fns/locale';`; L6: `import { AlertCircle, AlertTriangle, Info, CheckCircle, X } from 'lucide-react';`; L7: `import { resolveAlert } from '../../store/slices/alertSlice';`
- Main declarations/components/classes: L21: `const alerts = useSelector((state) => state.alerts.items);`; L26: `function handleClickOutside(event) {`
- React hooks/state blocks: L18: `const dispatch = useDispatch();`; L21: `const alerts = useSelector((state) => state.alerts.items);`; L25: `useEffect(() => {`
- Exports: L16: `export default function AlertPopover({ isOpen, onClose }) {`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/services/companyService.js`
- Imports/requires: L1: `import api from './api';`
- Exports: L2: `export const companyService = {`
- Why it exists: contains reusable business logic outside routes/controllers.

### `client/src/services/socket.js`
- Imports/requires: L1: `import { io } from 'socket.io-client';`
- Exports: L6: `export const getSocket = (token) => {`; L35: `export const disconnectSocket = () => {`
- Why it exists: contains reusable business logic outside routes/controllers.

### `client/src/store/slices/alertSlice.js`
- Imports/requires: L1: `import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';`; L2: `import api from '../../services/api';`
- Main declarations/components/classes: L88: `const currentIds = new Set(state.items.map(i => i._id));`; L89: `const newlyAdded = newItems.filter(i => !currentIds.has(i._id));`; L99: `const index = state.items.findIndex(a => a._id === action.payload._id);`
- Exports: L5: `export const fetchCatchupAlerts = createAsyncThunk(`; L19: `export const acknowledgeAlert = createAsyncThunk(`; L32: `export const resolveAlert = createAsyncThunk(`; L111: `export const { alertReceived, markAlertsRead, clearAlerts } = alertSlice.actions;`; L112: `export default alertSlice.reducer;`
- Why it exists: centralizes Redux state, async thunks, middleware, or RTK Query cache.

### `client/src/store/middleware/socketMiddleware.js`
- Imports/requires: L1: `import { getSocket, disconnectSocket } from '../../services/socket';`; L2: `import { alertReceived, fetchCatchupAlerts } from '../slices/alertSlice';`; L3: `import { logout } from '../slices/authSlice';`; L4: `import checkinService from '../../services/checkinService';`
- Main declarations/components/classes: L6: `const socketMiddleware = (store) => {`
- Exports: L86: `export default socketMiddleware;`
- Why it exists: centralizes Redux state, async thunks, middleware, or RTK Query cache.

### `server/tests/unit/services/AbsenceService.test.js`
- Imports/requires: L1: `const AbsenceService = require('../../../src/services/AbsenceService');`; L2: `const Patient = require('../../../src/models/Patient');`; L3: `const Attendance = require('../../../src/models/Attendance');`; L4: `const AlertService = require('../../../src/services/AlertService');`; L5: `const SmsService = require('../../../src/services/SmsService');`; L6: `const eventBus = require('../../../src/events/eventBus');`
- Test cases/setup: L14: `describe('AbsenceService', () => {`; L15: `beforeEach(() => {`; L19: `describe('detectAbsences', () => {`; L20: `it('should check all active patients with schedules', async () => {`; L40: `describe('_checkPatientAbsence', () => {`; L41: `it('should create an alert and send SMS if 2 scheduled sessions are missed', async () => {`; L67: `it('should skip excused absences when counting consecutive missed sessions', async () => {`; L96: `it('should not create alert when no scheduled days are available', async () => {`
- Why it exists: contains reusable business logic outside routes/controllers.

### `server/tests/unit/services/AlertService.test.js`
- Imports/requires: L1: `const AlertService = require('../../../src/services/AlertService');`; L2: `const Alert = require('../../../src/models/Alert');`; L3: `const mongoose = require('mongoose');`
- Test cases/setup: L7: `describe('AlertService', () => {`; L12: `beforeEach(() => {`; L19: `describe('createOrUpdateAlert', () => {`; L20: `it('should create or update an alert and return populated result', async () => {`; L41: `describe('findForRole', () => {`; L42: `it('should keep absence and balance alerts visible to admins', async () => {`; L54: `it('should restrict physios to clinical alerts even when another type is requested', async () => {`; L70: `describe('acknowledge', () => {`; L71: `it('should mark alert as acknowledged', async () => {`; L81: `describe('resolve', () => {`; L82: `it('should mark alert as resolved', async () => {`
- Why it exists: contains reusable business logic outside routes/controllers.

### `server/tests/unit/services/CompanyService.test.js`
- Imports/requires: L1: `const CompanyService = require('../../../src/services/CompanyService');`; L2: `const Company = require('../../../src/models/Company');`; L3: `const Contract = require('../../../src/models/Contract');`
- Test cases/setup: L8: `describe('CompanyService', () => {`; L12: `beforeEach(() => {`; L18: `describe('createCompany', () => {`; L19: `it('should create a company', async () => {`; L32: `describe('listCompanies', () => {`; L33: `it('should list all companies with contracts', async () => {`; L49: `describe('getCompanyById', () => {`; L50: `it('should return company with contracts', async () => {`; L59: `it('should throw if not found', async () => {`; L65: `describe('updateCompany', () => {`; L66: `it('should update company info', async () => {`; L76: `describe('deactivateContract', () => {`; L77: `it('should mark contract as inactive', async () => {`
- Why it exists: contains reusable business logic outside routes/controllers.

### `server/tests/unit/services/SmsService.test.js`
- Imports/requires: L1: `const SmsService = require('../../../src/services/SmsService');`; L2: `const twilio = require('twilio');`
- Test cases/setup: L6: `describe('SmsService', () => {`; L9: `beforeEach(() => {`; L19: `describe('formatEgyptianNumber', () => {`; L20: `it('should format 010 number correctly', () => {`; L24: `it('should handle already formatted numbers', () => {`; L29: `describe('sendAbsenceWarning', () => {`; L30: `it('should return mock success if SMS_ENABLED is false', async () => {`; L36: `it('should call twilio if SMS_ENABLED is true', async () => {`
- Why it exists: contains reusable business logic outside routes/controllers.

## 4. Key Decisions

- Use EventBus so services emit domain events without depending directly on Socket.IO or persistence.
- Persist alert status/severity/type so active alerts survive reloads and can be acknowledged/resolved.
- Deactivate contracts instead of editing prices to preserve billing history.
- Throttle absence SMS through alert metadata to avoid repeated texts for the same condition.
- Use Redux + Socket.IO middleware so dashboards share one real-time alert model.

## 5. How It Connects

Check-in, absence, and balance logic emit events through `eventBus`. `alertHandler.js` persists alerts via `AlertService`; `socketBridge.js` broadcasts them. Company routes call `CompanyService`, and patient/check-in billing reads contract prices. Frontend alert badge, toast, popover, slice, and socket middleware render the live backend stream.

## 6. Likely Discussion Questions

1. **Why use EventBus?**
   - It decouples domain services from transport and persistence; bridges decide how to store/broadcast events.
2. **How are duplicate alerts avoided?**
   - `AlertService` creates or updates active patient/type alerts instead of blindly inserting duplicates.
3. **Why deactivate contracts?**
   - Old attendance revenue must remain explainable using the price active at check-in time.
4. **How does absence detection work?**
   - It walks scheduled days backward, checks attendance, skips excused absences, and counts consecutive misses.
5. **How is SMS spam reduced?**
   - Alert metadata stores `lastSmsSent`; SMS is skipped until enough time has passed.
6. **Where does a new alert appear?**
   - Socket middleware dispatches alert actions and `AlertContainer`/`AlertPopover` render them.
7. **Who manages contracts?**
   - Company routes require auth and admin/receptionist RBAC.
8. **How do contracts affect billing?**
   - Patients reference company/contract IDs; attendance/dashboard revenue uses contract price or self-pay price.
9. **Why bilingual alert messages?**
   - The app is Arabic/English from day one, so alert content is stored for both languages.
10. **What tests cover this area?**
   - Absence, alert, company, and SMS service tests cover the key backend behavior.
