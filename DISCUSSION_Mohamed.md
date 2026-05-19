# Discussion Guide — Mohamed Salah

## 1. Overview

**Role:** Team Lead · Auth & Infrastructure

Mohamed owns the authentication boundary, server bootstrap, security middleware, staff/admin infrastructure, shared API client, and global app composition. His work ensures every request enters through controlled phone/password auth, JWT validation, role checks, rate limits, security headers, audit logs, and consistent client session state.

## 2. Files Owned

- `.gitignore`
- `client/.env`
- `client/src/main.jsx`
- `client/src/App.jsx`
- `client/src/hooks/useAuth.js`
- `client/src/pages/auth/LoginPage.jsx`
- `client/src/components/atoms/ChangePasswordModal.jsx`
- `client/src/services/api.js`
- `client/src/store/index.js`
- `client/src/store/slices/authSlice.js`
- `server/.env`
- `server/index.js`
- `server/src/app.js`
- `server/src/controllers/auth.controller.js`
- `server/src/controllers/admin.controller.js`
- `server/src/middleware/auth.js`
- `server/src/middleware/headers.js`
- `server/src/middleware/rateLimit.js`
- `server/src/middleware/rbac.js`
- `server/src/middleware/security.js`
- `server/src/routes/auth.routes.js`
- `server/src/routes/admin.routes.js`
- `server/src/services/AuthService.js`
- `server/src/services/AdminService.js`
- `server/src/models/User.js`
- `server/src/models/RefreshSession.js`
- `server/src/models/AuditLog.js`
- `server/src/utils/jwt.js`
- `server/src/utils/phone.js`
- `server/src/utils/logger.js`
- `server/tests/unit/services/AuthService.test.js`
- `server/tests/unit/services/AdminService.test.js`
- `server/tests/unit/utils/phone.test.js`

## 3. Line-by-Line Walkthrough

Walkthroughs are organized by meaningful code blocks: imports/requires, constants/config/schema, functions/classes/components/routes/hooks, exports, and the reason each block exists. Line references point to the exact source locations to discuss in a viva.

### `.gitignore`
- Purpose: active source/config file with 44 lines, kept because runtime or tooling references it.

### `client/.env`
- Keys present: VITE_API_URL. Values are intentionally not repeated.
- Why it exists: these keys are loaded by Vite or dotenv and affect runtime connectivity/security.

### `client/src/main.jsx`
- Imports/requires: L1: `import { StrictMode } from 'react';`; L2: `import { createRoot } from 'react-dom/client';`; L3: `import { Provider } from 'react-redux';`; L4: `import { store } from './store';`; L5: `import './index.css';`; L6: `import './i18n';`; L7: `import App from './App.jsx';`
- Why it exists: application entry/composition file required at runtime.

### `client/src/App.jsx`
- Imports/requires: L1: `import { BrowserRouter, Routes, Route, Navigate, Outlet, useNavigate, useLocation } from 'react-router-dom';`; L2: `import { useTranslation } from 'react-i18next';`; L3: `import { useEffect, useRef, useState } from 'react';`; L4: `import { useDispatch, useSelector } from 'react-redux';`; L5: `import { Bell, LogOut, TrendingUp, WifiOff, KeyRound, Menu, X as XIcon, ChevronDown } from 'lucide-react';`; L6: `import { useAuth } from './hooks/useAuth';`; L7: `import LoginPage from './pages/auth/LoginPage';`; L8: `import LanguageToggle from './components/atoms/LanguageToggle';`; L9: `import AlertBadge from './components/atoms/AlertBadge';`; L10: `import AlertContainer from './components/organisms/AlertContainer';`; L11: `import AlertPopover from './components/organisms/AlertPopover';`; L12: `import ChangePasswordModal from './components/atoms/ChangePasswordModal';`
- Main declarations/components/classes: L27: `function ProtectedRoute({ children, allowedRoles }) {`; L36: `function useOnlineStatus() {`; L40: `const setOnline = () => setIsOnline(true);`; L41: `const setOffline = () => setIsOnline(false);`; L53: `function SocketManager() {`; L69: `function UserMenu({ user, onChangePw, onLogout, t }) {`; L75: `const handler = (e) => {`; L135: `function DashboardLayout() {`; L141: `const unreadCount = useSelector((state) => state.alerts.unreadCount);`; L159: `const isActive = (path) => {`; L166: `const handleMobileNav = (path) => {`; L171: `const handleNotificationsClick = () => {`; L296: `function DashboardSwitcher() {`; L316: `function NotFoundPage() {`; L330: `function App() {`
- React hooks/state blocks: L37: `const [isOnline, setIsOnline] = useState(() => navigator.onLine);`; L39: `useEffect(() => {`; L55: `const dispatch = useDispatch();`; L57: `useEffect(() => {`; L70: `const [open, setOpen] = useState(false);`; L73: `useEffect(() => {`; L140: `const dispatch = useDispatch();`; L141: `const unreadCount = useSelector((state) => state.alerts.unreadCount);`; L144: `const [isPopoverOpen, setIsPopoverOpen] = useState(false);`; L145: `const [isChangePwOpen, setIsChangePwOpen] = useState(false);`; L146: `const [mobileMenuOpen, setMobileMenuOpen] = useState(false);`
- Exports: L364: `export default App;`

### `client/src/hooks/useAuth.js`
- Imports/requires: L1: `import { useSelector, useDispatch } from 'react-redux';`; L2: `import {`; L9: `import api from '../services/api';`
- Main declarations/components/classes: L17: `const login = async (phone, password) => {`; L33: `const logout = async () => {`
- React hooks/state blocks: L12: `const dispatch = useDispatch();`; L13: `const { user, token, isAuthenticated, loading, error } = useSelector(`

### `client/src/pages/auth/LoginPage.jsx`
- Imports/requires: L1: `import { useState } from 'react';`; L2: `import { useTranslation } from 'react-i18next';`; L3: `import { useNavigate } from 'react-router-dom';`; L4: `import { useAuth } from '../../hooks/useAuth';`; L5: `import Button from '../../components/atoms/Button';`; L6: `import Input from '../../components/atoms/Input';`; L7: `import LanguageToggle from '../../components/atoms/LanguageToggle';`
- Main declarations/components/classes: L24: `const handleSubmit = async (e) => {`; L37: `const getErrorKey = (msg = '') => {`
- React hooks/state blocks: L21: `const [phone, setPhone] = useState('');`; L22: `const [password, setPassword] = useState('');`
- Exports: L17: `export default function LoginPage() {`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/components/atoms/ChangePasswordModal.jsx`
- Imports/requires: L1: `import { useState } from 'react';`; L2: `import { useTranslation } from 'react-i18next';`; L3: `import Modal from './Modal';`; L4: `import Input from './Input';`; L5: `import Button from './Button';`; L6: `import api from '../../services/api';`
- Main declarations/components/classes: L15: `const handleClose = () => {`; L22: `const handleSubmit = async () => {`
- React hooks/state blocks: L10: `const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });`; L11: `const [loading, setLoading] = useState(false);`; L12: `const [error, setError] = useState(null);`; L13: `const [success, setSuccess] = useState(false);`
- Exports: L8: `export default function ChangePasswordModal({ isOpen, onClose }) {`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/services/api.js`
- Imports/requires: L1: `import axios from 'axios';`; L2: `import { store } from '../store';`; L3: `import { loginSuccess, logout } from '../store/slices/authSlice';`
- Exports: L53: `export default api;`
- Why it exists: contains reusable business logic outside routes/controllers.

### `client/src/store/index.js`
- Imports/requires: L1: `import { configureStore } from '@reduxjs/toolkit';`; L2: `import authReducer from './slices/authSlice';`; L3: `import patientReducer from './slices/patientSlice';`; L4: `import checkinReducer from './slices/checkinSlice';`; L5: `import alertReducer from './slices/alertSlice';`; L6: `import clinicalReducer from './slices/clinicalSlice';`; L7: `import socketMiddleware from './middleware/socketMiddleware';`; L8: `import { dashboardApi } from './api/dashboardApi';`
- Exports: L10: `export const store = configureStore({`
- Why it exists: centralizes Redux state, async thunks, middleware, or RTK Query cache.

### `client/src/store/slices/authSlice.js`
- Imports/requires: L1: `import { createSlice } from '@reduxjs/toolkit';`
- Exports: L51: `export const { loginStart, loginSuccess, loginFailure, logout, clearError } = authSlice.actions;`; L52: `export default authSlice.reducer;`
- Why it exists: centralizes Redux state, async thunks, middleware, or RTK Query cache.

### `server/.env`
- Keys present: PORT, HOST, NODE_ENV, MONGODB_URI, JWT_SECRET, FRONTEND_URL. Values are intentionally not repeated.
- Why it exists: these keys are loaded by Vite or dotenv and affect runtime connectivity/security.

### `server/index.js`
- Imports/requires: L1: `require('dotenv').config();`; L2: `const http = require('http');`; L3: `const { Server } = require('socket.io');`; L4: `const mongoose = require('mongoose');`; L6: `const app = require('./src/app');`; L7: `const connectDB = require('./src/config/database');`; L8: `const initSocketBridge = require('./src/events/socketBridge');`; L9: `const initAlertHandler = require('./src/events/alertHandler');`; L10: `const initAbsenceDetection = require('./src/jobs/absenceDetection');`; L11: `const { getJwtSecret, verifyAccessToken } = require('./src/utils/jwt');`; L12: `const logger = require('./src/utils/logger');`
- Main declarations/components/classes: L17: `async function startServer() {`; L83: `const server = httpServer.listen(PORT, HOST, () => {`; L97: `function gracefulShutdown(server, io) {`
- Why it exists: application entry/composition file required at runtime.

### `server/src/app.js`
- Imports/requires: L9: `const express = require('express');`; L10: `const helmet = require('helmet');`; L11: `const mongoSanitize = require('express-mongo-sanitize');`; L12: `const cors = require('cors');`; L13: `const cookieParser = require('cookie-parser');`; L14: `const morgan = require('morgan');`; L15: `const logger = require('./utils/logger');`; L16: `const { generalLimiter } = require('./middleware/rateLimit');`; L19: `const securityGate = require('./middleware/security');`; L20: `const headersMiddleware = require('./middleware/headers');`; L23: `const authRoutes = require('./routes/auth.routes');`; L24: `const adminRoutes = require('./routes/admin.routes');`
- Main declarations/components/classes: L151: `const server = app.listen(PORT, () => {`
- Express middleware/routes: L40: `app.use(morgan('dev'));`; L55: `app.use(cors({`; L68: `app.use(helmet({`; L81: `app.use(mongoSanitize({`; L87: `app.use(cookieParser());`; L90: `app.use(express.json());`; L91: `app.use(express.urlencoded({ extended: true }));`; L94: `app.use(securityGate);`; L97: `app.use(headersMiddleware);`; L100: `app.use('/api', generalLimiter);`; L107: `app.get('/health', (req, res) => {`; L112: `app.use('/api/auth', authRoutes);`; L113: `app.use('/api/admin', adminRoutes);`; L114: `app.use('/api/patients', patientRoutes);`; L115: `app.use('/api/companies', companyRoutes);`; L116: `app.use('/api/checkins', checkinRoutes);`; L117: `app.use('/api/clinical', clinicalRoutes);`; L118: `app.use('/api/alerts', alertRoutes);`
- Exports: L147: `module.exports = app;`; L156: `module.exports.server = server;`

### `server/src/controllers/auth.controller.js`
- Imports/requires: L11: `const authService = require('../services/AuthService');`
- Main declarations/components/classes: L16: `const asyncHandler = (fn) => (req, res, next) => {`; L24: `const login = asyncHandler(async (req, res) => {`; L61: `const refresh = asyncHandler(async (req, res) => {`; L80: `const logout = asyncHandler(async (req, res) => {`; L99: `const changePassword = asyncHandler(async (req, res) => {`
- Exports: L111: `module.exports = {`
- Why it exists: converts HTTP requests into service calls and formats status/JSON responses.

### `server/src/controllers/admin.controller.js`
- Imports/requires: L1: `const AdminService = require('../services/AdminService');`; L2: `const AuditLog = require('../models/AuditLog');`
- Main declarations/components/classes: L4: `function requireAuth(req, res) {`; L12: `async function createStaff(req, res) {`; L25: `async function resetPassword(req, res) {`; L41: `async function getAuditLogs(req, res) {`; L72: `async function listStaff(req, res) {`; L82: `async function updateStaff(req, res) {`
- Exports: L96: `module.exports = {`
- Why it exists: converts HTTP requests into service calls and formats status/JSON responses.

### `server/src/middleware/auth.js`
- Imports/requires: L1: `const { verifyAccessToken } = require('../utils/jwt');`; L2: `const User = require('../models/User');`
- Main declarations/components/classes: L4: `const asyncHandler = (fn) => (req, res, next) => {`; L8: `const authenticate = asyncHandler(async (req, res, next) => {`; L38: `const optionalAuth = asyncHandler(async (req, res, next) => {`
- Exports: L60: `module.exports = { authenticate, optionalAuth };`

### `server/src/middleware/headers.js`
- Main declarations/components/classes: L9: `const headersMiddleware = (req, res, next) => {`; L31: `function generateRequestId() {`
- Exports: L35: `module.exports = headersMiddleware;`

### `server/src/middleware/rateLimit.js`
- Imports/requires: L1: `const rateLimit = require('express-rate-limit');`
- Exports: L22: `module.exports = { loginLimiter, generalLimiter };`

### `server/src/middleware/rbac.js`
- Main declarations/components/classes: L5: `function guard(allowedRoles = []) {`
- Exports: L15: `module.exports = { guard };`

### `server/src/middleware/security.js`
- Main declarations/components/classes: L9: `const securityGate = (req, res, next) => {`
- Exports: L26: `module.exports = securityGate;`

### `server/src/routes/auth.routes.js`
- Imports/requires: L11: `const express = require('express');`; L14: `const securityGate = require('../middleware/security');`; L15: `const { loginLimiter } = require('../middleware/rateLimit');`; L16: `const { authenticate } = require('../middleware/auth');`; L17: `const authController = require('../controllers/auth.controller');`
- Route definitions: L24: `router.post('/login', loginLimiter, securityGate, authController.login);`; L30: `router.post('/refresh', authController.refresh);`; L36: `router.post('/logout', authController.logout);`; L42: `router.post('/change-password', authenticate, authController.changePassword);`
- Exports: L44: `module.exports = router;`
- Why it exists: maps URL/method/RBAC to controller handlers without business logic.

### `server/src/routes/admin.routes.js`
- Imports/requires: L1: `const express = require('express');`; L3: `const { createStaff, listStaff, updateStaff, resetPassword, getAuditLogs } = require('../controllers/admin.controller');`; L4: `const { guard } = require('../middleware/rbac');`; L5: `const { authenticate } = require('../middleware/auth');`
- Route definitions: L11: `router.get('/staff', guard(['admin']), listStaff);`; L12: `router.post('/staff', guard(['admin']), createStaff);`; L13: `router.patch('/staff/:id', guard(['admin']), updateStaff);`; L16: `router.post('/staff/reset-password', guard(['admin']), resetPassword);`; L19: `router.get('/audit-logs', guard(['admin']), getAuditLogs);`
- Exports: L21: `module.exports = router;`
- Why it exists: maps URL/method/RBAC to controller handlers without business logic.

### `server/src/services/AuthService.js`
- Imports/requires: L1: `const User = require('../models/User');`; L2: `const Patient = require('../models/Patient');`; L3: `const RefreshSession = require('../models/RefreshSession');`; L4: `const AuditLog = require('../models/AuditLog');`; L5: `const crypto = require('crypto');`; L6: `const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/jwt');`; L7: `const { normalizePhone } = require('../utils/phone');`
- Main declarations/components/classes: L9: `class AuthService {`
- Exports: L284: `module.exports = new AuthService();`
- Why it exists: contains reusable business logic outside routes/controllers.

### `server/src/services/AdminService.js`
- Imports/requires: L1: `const User = require('../models/User');`; L2: `const AuditLog = require('../models/AuditLog');`
- Main declarations/components/classes: L4: `class AdminService {`
- Exports: L138: `module.exports = new AdminService();`
- Why it exists: contains reusable business logic outside routes/controllers.

### `server/src/models/User.js`
- Imports/requires: L1: `const mongoose = require('mongoose');`; L2: `const bcrypt = require('bcryptjs');`
- Schema/field blocks: L4: `const userSchema = new mongoose.Schema({`; L5: `phone: {`; L13: `name: {`; L18: `password: {`; L23: `role: {`; L28: `active: {`; L33: `failedAttempts: {`; L37: `lockedUntil: {`; L42: `timestamps: true`
- Exports: L78: `module.exports = mongoose.model('User', userSchema);`
- Why it exists: defines persisted MongoDB shape and validation used by services/tests.

### `server/src/models/RefreshSession.js`
- Imports/requires: L1: `const mongoose = require('mongoose');`
- Schema/field blocks: L3: `const refreshSessionSchema = new mongoose.Schema({`; L4: `userId: {`; L10: `sessionId: {`; L15: `tokenHash: {`; L19: `expiresAt: {`; L24: `revokedAt: {`; L28: `userAgent: {`; L32: `ipAddress: {`; L37: `timestamps: true`
- Exports: L50: `module.exports = mongoose.model('RefreshSession', refreshSessionSchema);`
- Why it exists: defines persisted MongoDB shape and validation used by services/tests.

### `server/src/models/AuditLog.js`
- Imports/requires: L1: `const mongoose = require('mongoose');`
- Schema/field blocks: L3: `const auditLogSchema = new mongoose.Schema({`; L4: `actionType: {`; L17: `actorUserId: {`; L23: `targetUserId: {`; L28: `timestamp: {`; L34: `outcome: {`; L39: `metadata: {`; L43: `reason: {`; L48: `timestamps: true`
- Exports: L56: `module.exports = mongoose.model('AuditLog', auditLogSchema);`
- Why it exists: defines persisted MongoDB shape and validation used by services/tests.

### `server/src/utils/jwt.js`
- Imports/requires: L1: `const jwt = require('jsonwebtoken');`
- Main declarations/components/classes: L6: `function getJwtSecret() {`; L23: `function generateAccessToken(payload) {`; L43: `function generateRefreshToken(sessionId) {`; L60: `function verifyAccessToken(token) {`; L72: `function verifyRefreshToken(token) {`; L83: `function decodeToken(token) {`
- Exports: L91: `module.exports = {`

### `server/src/utils/phone.js`
- Imports/requires: L1: `const libphonenumber = require('libphonenumber-js');`
- Main declarations/components/classes: L8: `function normalizePhone(phone) {`; L44: `function isValidEgyptianPhone(phone) {`; L60: `function formatPhoneForDisplay(phone) {`
- Exports: L74: `module.exports = {`

### `server/src/utils/logger.js`
- Main declarations/components/classes: L6: `function redact(msg) {`; L11: `function formatArgs(args) {`
- Exports: L42: `module.exports = logger;`

### `server/tests/unit/services/AuthService.test.js`
- Imports/requires: L1: `const AuthService = require('../../../src/services/AuthService');`; L2: `const User = require('../../../src/models/User');`; L3: `const Patient = require('../../../src/models/Patient');`; L4: `const RefreshSession = require('../../../src/models/RefreshSession');`; L5: `const AuditLog = require('../../../src/models/AuditLog');`; L6: `const jwtUtils = require('../../../src/utils/jwt');`
- Test cases/setup: L14: `describe('AuthService', () => {`; L15: `beforeEach(() => {`; L19: `describe('login', () => {`; L20: `it('should login successfully with correct credentials', async () => {`; L46: `it('should throw error if user not found', async () => {`; L51: `it('should throw error if password invalid', async () => {`; L66: `it('should block patient login when the linked patient record is not active', async () => {`; L85: `describe('refreshAccessToken', () => {`; L86: `it('should return new access token if refresh token is valid', async () => {`; L111: `describe('logout', () => {`; L112: `it('should revoke session on logout', async () => {`
- Why it exists: contains reusable business logic outside routes/controllers.

### `server/tests/unit/services/AdminService.test.js`
- Imports/requires: L1: `const AdminService = require('../../../src/services/AdminService');`; L2: `const User = require('../../../src/models/User');`; L3: `const AuditLog = require('../../../src/models/AuditLog');`
- Test cases/setup: L8: `describe('AdminService', () => {`; L9: `beforeEach(() => {`; L13: `describe('createStaff', () => {`; L14: `it('should create staff account successfully', async () => {`; L31: `it('should allow admins to create receptionist accounts', async () => {`; L52: `it('should throw if role is invalid', async () => {`; L58: `describe('resetPassword', () => {`; L59: `it('should reset password for user', async () => {`
- Why it exists: contains reusable business logic outside routes/controllers.

### `server/tests/unit/utils/phone.test.js`
- Imports/requires: L1: `const { normalizePhone, isValidEgyptianPhone } = require('../../../src/utils/phone');`
- Test cases/setup: L3: `describe('phone utils', () => {`; L4: `it('should normalize Egyptian E.164 numbers into local login format', () => {`; L9: `it('should reject non-Egyptian mobile numbers', () => {`

## 4. Key Decisions

- Phone-number authentication follows the Egyptian clinic requirement and avoids unused email/OAuth flows.
- Short-lived JWT access tokens plus persisted refresh sessions balance stateless API calls with logout/revocation.
- CORS, Helmet, Mongo sanitization, rate limiting, auth, and RBAC are centralized before routes for consistent security.
- Controllers only translate HTTP; AuthService/AdminService hold business logic to satisfy MVC + service-layer architecture.
- Security-sensitive actions are written to AuditLog so staff/account changes can be defended during review.

## 5. How It Connects

Frontend login and password changes call `api.js`, which sends requests to `/api/auth`. Auth routes delegate to `auth.controller.js`, then `AuthService`, which reads `User`, creates `RefreshSession`, writes `AuditLog`, and returns session data. `App.jsx`, `useAuth.js`, `authSlice.js`, Express auth middleware, RBAC guards, and Socket.IO startup all enforce the same role/session model.

## 6. Likely Discussion Questions

1. **Why phone auth instead of email?**
   - The requirements specify Egyptian phone-based accounts, so `normalizePhone` and `User.phone` enforce 010/011/012/015 formats.
2. **Why store refresh sessions?**
   - Access tokens remain stateless, but refresh sessions allow logout, password-change revocation, expiry checks, and auditability.
3. **Where is password hashing guaranteed?**
   - `User.js` hashes modified passwords in the pre-save hook, so account creation and password changes share one hashing path.
4. **How are admin-only APIs protected?**
   - `admin.routes.js` applies `authenticate` first and then `guard(['admin'])` on staff/audit routes.
5. **Why use an Axios interceptor?**
   - It attaches access tokens and handles auth failures centrally instead of duplicating session logic in every page.
6. **Why rate limit login separately?**
   - The whole API has a general limiter, while credential submission needs stricter brute-force protection.
7. **How does the UI choose a dashboard?**
   - `App.jsx` reads `user.role` from `useAuth` and routes users to admin, physio, receptionist, or patient screens.
8. **What blocks inactive users?**
   - `AuthService` checks `active` on login/refresh and middleware guards protected routes with authenticated roles.
9. **Why wrap logging?**
   - `logger.js` centralizes formatting and redaction so sensitive data is not accidentally printed.
10. **How is service-layer architecture preserved?**
   - Routes define endpoints, controllers parse HTTP, and services contain the business decisions.
