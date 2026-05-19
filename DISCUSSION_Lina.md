# Discussion Guide — Lina

## 1. Overview

**Role:** Frontend · Admin & Check-in Flows

Lina owns reusable UI atoms, receptionist/admin screens, QR/manual check-in interaction, company admin UI, and offline queue screens. Her area is optimized for busy clinic reception: fast feedback, clear modals, safe actions, and responsive layouts.

## 2. Files Owned

- `client/src/index.css`
- `client/src/components/atoms/BackButton.jsx`
- `client/src/components/atoms/Badge.jsx`
- `client/src/components/atoms/Button.jsx`
- `client/src/components/atoms/Input.jsx`
- `client/src/components/atoms/LanguageToggle.jsx`
- `client/src/components/atoms/Modal.jsx`
- `client/src/components/atoms/Skeleton.jsx`
- `client/src/components/atoms/Spinner.jsx`
- `client/src/components/atoms/Toast.jsx`
- `client/src/components/checkins/ConfirmationCard.jsx`
- `client/src/components/checkins/ManualSearch.jsx`
- `client/src/components/checkins/OverrideModal.jsx`
- `client/src/components/checkins/Scanner.jsx`
- `client/src/pages/admin/StaffManagementPage.jsx`
- `client/src/pages/checkins/CheckinPage.jsx`
- `client/src/pages/checkins/CheckinHistoryPage.jsx`
- `client/src/pages/checkins/QueuePage.jsx`
- `client/src/pages/companies/CompaniesPage.jsx`
- `client/src/pages/dashboard/ReceptionistDashboard.jsx`

## 3. Line-by-Line Walkthrough

Walkthroughs are organized by meaningful code blocks: imports/requires, constants/config/schema, functions/classes/components/routes/hooks, exports, and the reason each block exists. Line references point to the exact source locations to discuss in a viva.

### `client/src/index.css`
- Global stylesheet (46 lines): Tailwind layers, app tokens, base layout, and utility styling.
- Important style blocks: L1: `@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700&family=Inter:wght@300;400;500;600;7`; L3: `@tailwind base;`; L4: `@tailwind components;`; L5: `@tailwind utilities;`; L7: `@layer base {`; L24: `@apply outline-2 outline-offset-2 outline-primary-500;`; L28: `body {`; L29: `@apply text-surface-900 bg-surface-50;`; L33: `@media print {`; L34: `.no-print { display: none !important; }`; L35: `.print-only { display: block !important; }`; L36: `body { background: white !important; }`; L39: `@keyframes scan-line {`; L44: `.animate-scan-line {`

### `client/src/components/atoms/BackButton.jsx`
- Imports/requires: L1: `import React from 'react';`; L2: `import { useNavigate } from 'react-router-dom';`; L3: `import { ArrowLeft, ArrowRight } from 'lucide-react';`; L4: `import { useTranslation } from 'react-i18next';`
- Main declarations/components/classes: L6: `const BackButton = ({ to, label, className = '' }) => {`
- Exports: L22: `export default BackButton;`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/components/atoms/Badge.jsx`
- Exports: L17: `export default function Badge({ children, variant = 'neutral', size = 'md', className = '' }) {`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/components/atoms/Button.jsx`
- Imports/requires: L1: `import { forwardRef } from 'react';`; L2: `import Spinner from './Spinner';`
- Exports: L46: `export default Button;`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/components/atoms/Input.jsx`
- Imports/requires: L1: `import { forwardRef } from 'react';`
- Exports: L50: `export default Input;`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/components/atoms/LanguageToggle.jsx`
- Imports/requires: L1: `import { useTranslation } from 'react-i18next';`
- Main declarations/components/classes: L6: `const toggleLanguage = () => {`
- Exports: L3: `export default function LanguageToggle() {`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/components/atoms/Modal.jsx`
- Imports/requires: L1: `import { useEffect, useRef } from 'react';`; L2: `import { useTranslation } from 'react-i18next';`
- Main declarations/components/classes: L21: `const handleClose = () => onClose?.();`
- React hooks/state blocks: L8: `useEffect(() => {`; L18: `useEffect(() => {`
- Exports: L4: `export default function Modal({ isOpen, onClose, title, children }) {`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/components/atoms/Skeleton.jsx`
- Exports: L7: `export default function Skeleton({ className = '' }) {`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/components/atoms/Spinner.jsx`
- Exports: L7: `export default function Spinner({ size = 'md', className = '' }) {`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/components/atoms/Toast.jsx`
- Imports/requires: L1: `import { useEffect } from 'react';`; L2: `import { CheckCircle, XCircle, X } from 'lucide-react';`
- React hooks/state blocks: L9: `*   const [toast, setToast] = useState(null);`; L16: `useEffect(() => {`
- Exports: L15: `export default function Toast({ toast, onClose, duration = 3000 }) {`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/components/checkins/ConfirmationCard.jsx`
- Imports/requires: L1: `import React from 'react';`; L2: `import { useTranslation } from 'react-i18next';`; L3: `import { useNavigate } from 'react-router-dom';`; L4: `import Badge from '../atoms/Badge';`; L5: `import Button from '../atoms/Button';`
- Main declarations/components/classes: L11: `const ConfirmationCard = ({ patient, status, onDismiss }) => {`
- Exports: L71: `export default ConfirmationCard;`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/components/checkins/ManualSearch.jsx`
- Imports/requires: L1: `import React, { useState, useEffect, useCallback } from 'react';`; L2: `import { useTranslation } from 'react-i18next';`; L3: `import { patientService } from '../../services/patientService';`; L4: `import Input from '../atoms/Input';`; L5: `import Badge from '../atoms/Badge';`; L6: `import Spinner from '../atoms/Spinner';`
- Main declarations/components/classes: L12: `const ManualSearch = ({ onSelect }) => {`; L25: `const timer = setTimeout(async () => {`
- React hooks/state blocks: L14: `const [query, setQuery] = useState('');`; L15: `const [results, setResults] = useState([]);`; L16: `const [loading, setLoading] = useState(false);`; L19: `useEffect(() => {`
- Exports: L86: `export default ManualSearch;`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/components/checkins/OverrideModal.jsx`
- Imports/requires: L1: `import React, { useState } from 'react';`; L2: `import { useTranslation } from 'react-i18next';`; L3: `import Modal from '../atoms/Modal';`; L4: `import Badge from '../atoms/Badge';`; L5: `import Button from '../atoms/Button';`
- Main declarations/components/classes: L11: `const OverrideModal = ({ warnings, isOpen, onClose, onConfirm, loading }) => {`; L15: `const handleSubmit = (e) => {`
- React hooks/state blocks: L13: `const [reason, setReason] = useState('');`
- Exports: L79: `export default OverrideModal;`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/components/checkins/Scanner.jsx`
- Imports/requires: L1: `import React, { useEffect, useRef, useState } from 'react';`; L2: `import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';`; L3: `import { useTranslation } from 'react-i18next';`; L4: `import Spinner from '../atoms/Spinner';`
- Main declarations/components/classes: L10: `const Scanner = ({ onScan, active = true }) => {`; L37: `const startScanner = async () => {`
- React hooks/state blocks: L12: `const [error, setError] = useState(null);`; L13: `const [initializing, setInitializing] = useState(true);`; L19: `useEffect(() => { onScanRef.current = onScan; }, [onScan]);`; L21: `useEffect(() => {`
- Exports: L134: `export default Scanner;`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/pages/admin/StaffManagementPage.jsx`
- Imports/requires: L1: `import { useEffect, useState, useCallback } from 'react';`; L2: `import { useTranslation } from 'react-i18next';`; L3: `import { UserPlus, Shield, UserCheck, UserX, Users } from 'lucide-react';`; L4: `import api from '../../services/api';`; L5: `import Button from '../../components/atoms/Button';`; L6: `import Input from '../../components/atoms/Input';`; L7: `import Modal from '../../components/atoms/Modal';`; L8: `import Spinner from '../../components/atoms/Spinner';`; L9: `import Badge from '../../components/atoms/Badge';`; L10: `import BackButton from '../../components/atoms/BackButton';`; L11: `import Toast from '../../components/atoms/Toast';`
- Main declarations/components/classes: L41: `const showToast = useCallback((type, message) => setToast({ type, message }), []);`; L43: `const loadStaff = async () => {`; L58: `const handleCreate = async () => {`; L78: `const openEdit = (member) => {`; L84: `const handleEdit = async () => {`; L99: `const handleResetPassword = async () => {`
- React hooks/state blocks: L17: `const [staff, setStaff] = useState([]);`; L18: `const [loading, setLoading] = useState(true);`; L19: `const [error, setError] = useState(null);`; L22: `const [createModal, setCreateModal] = useState(false);`; L23: `const [createForm, setCreateForm] = useState({ phone: '', password: '', role: 'receptionist', name: '' });`; L24: `const [createLoading, setCreateLoading] = useState(false);`; L25: `const [createError, setCreateError] = useState(null);`; L28: `const [editModal, setEditModal] = useState(null); // { staff object }`; L29: `const [editForm, setEditForm] = useState({});`; L30: `const [editLoading, setEditLoading] = useState(false);`; L31: `const [editError, setEditError] = useState(null);`; L34: `const [resetModal, setResetModal] = useState(null); // { id, phone }`; L35: `const [newPassword, setNewPassword] = useState('');`; L36: `const [resetLoading, setResetLoading] = useState(false);`; L37: `const [resetError, setResetError] = useState(null);`; L40: `const [toast, setToast] = useState(null);`; L56: `useEffect(() => { loadStaff(); }, []);`
- Exports: L15: `export default function StaffManagementPage() {`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/pages/checkins/CheckinPage.jsx`
- Imports/requires: L1: `import React, { useState, useEffect } from 'react';`; L2: `import { useDispatch, useSelector } from 'react-redux';`; L3: `import { useTranslation } from 'react-i18next';`; L4: `import { Link } from 'react-router-dom';`; L5: `import {`; L12: `import Scanner from '../../components/checkins/Scanner';`; L13: `import ManualSearch from '../../components/checkins/ManualSearch';`; L14: `import ConfirmationCard from '../../components/checkins/ConfirmationCard';`; L15: `import OverrideModal from '../../components/checkins/OverrideModal';`; L16: `import CheckinClinicalModal from '../../components/clinical/CheckinClinicalModal';`; L17: `import SessionClinicalSummary from '../../components/clinical/SessionClinicalSummary';`; L18: `import { fetchClinicalSession, openModal, resetClinicalSession } from '../../store/slices/clinicalSlice';`
- Main declarations/components/classes: L28: `const CheckinPage = () => {`; L64: `const handleOnline = () => {`; L74: `const handleScan = React.useCallback((patientId) => {`; L91: `const filteredParts = parts.filter(p => p.length > 0);`; L116: `const handleManualSelect = (patient) => {`; L123: `const handleOverride = (reason) => {`; L149: `const handleClose = () => {`
- React hooks/state blocks: L30: `const dispatch = useDispatch();`; L40: `} = useSelector((state) => state.checkin);`; L41: `const { user } = useSelector((state) => state.auth);`; L43: `const [activeTab, setActiveTab] = useState('qr'); // 'qr' | 'manual'`; L44: `const [targetPatientId, setTargetPatientId] = useState(null);`; L55: `useEffect(() => {`; L109: `useEffect(() => {`; L132: `useEffect(() => {`
- Exports: L273: `export default CheckinPage;`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/pages/checkins/CheckinHistoryPage.jsx`
- Imports/requires: L1: `import React, { useState } from 'react';`; L2: `import { useTranslation } from 'react-i18next';`; L3: `import { useGetCheckinHistoryQuery } from '../../store/api/dashboardApi';`; L4: `import { Clock, ArrowLeft, ArrowRight, User, DollarSign, FilterX } from 'lucide-react';`; L5: `import { useNavigate, useSearchParams } from 'react-router-dom';`; L6: `import Badge from '../../components/atoms/Badge';`; L7: `import Button from '../../components/atoms/Button';`; L8: `import BackButton from '../../components/atoms/BackButton';`
- Main declarations/components/classes: L10: `const CheckinHistoryPage = () => {`
- React hooks/state blocks: L15: `const [page, setPage] = useState(1);`
- Exports: L172: `export default CheckinHistoryPage;`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/pages/checkins/QueuePage.jsx`
- Imports/requires: L1: `import React, { useEffect, useState } from 'react';`; L2: `import { useTranslation } from 'react-i18next';`; L3: `import { useDispatch } from 'react-redux';`; L4: `import { useNavigate } from 'react-router-dom';`; L5: `import offlineQueue from '../../services/offlineQueue';`; L6: `import checkinService from '../../services/checkinService';`; L7: `import { fetchPendingCount } from '../../store/slices/checkinSlice';`; L8: `import Button from '../../components/atoms/Button';`; L9: `import Badge from '../../components/atoms/Badge';`; L10: `import OverrideModal from '../../components/checkins/OverrideModal';`; L11: `import BackButton from '../../components/atoms/BackButton';`
- Main declarations/components/classes: L17: `const QueuePage = () => {`; L27: `const loadItems = async () => {`; L38: `const handleDiscard = async (id) => {`; L44: `const handleRetryOverride = async (reason) => {`
- React hooks/state blocks: L19: `const dispatch = useDispatch();`; L22: `const [items, setItems] = useState([]);`; L23: `const [loading, setLoading] = useState(true);`; L24: `const [resolving, setResolving] = useState(null); // ID of item being resolved`; L25: `const [showOverride, setShowOverride] = useState(null); // Item being overridden`; L34: `useEffect(() => {`
- Exports: L172: `export default QueuePage;`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/pages/companies/CompaniesPage.jsx`
- Imports/requires: L1: `import { useEffect, useState } from 'react';`; L2: `import { useTranslation } from 'react-i18next';`; L3: `import { companyService } from '../../services/companyService';`; L4: `import Button from '../../components/atoms/Button';`; L5: `import Input from '../../components/atoms/Input';`; L6: `import Modal from '../../components/atoms/Modal';`; L7: `import Spinner from '../../components/atoms/Spinner';`; L8: `import BackButton from '../../components/atoms/BackButton';`
- Main declarations/components/classes: L26: `const loadCompanies = () => {`; L33: `const handleAddCompany = async () => {`; L44: `const handleAddContract = async () => {`; L58: `const handleDeactivate = async (companyId, contractId) => {`
- React hooks/state blocks: L12: `const [companies, setCompanies] = useState([]);`; L13: `const [loading, setLoading] = useState(true);`; L14: `const [expanded, setExpanded] = useState(null);`; L17: `const [companyModal, setCompanyModal] = useState(false);`; L18: `const [companyForm, setCompanyForm] = useState({ name: '', contactPerson: '' });`; L19: `const [companyLoading, setCompanyLoading] = useState(false);`; L22: `const [contractModal, setContractModal] = useState({ open: false, companyId: null });`; L23: `const [contractForm, setContractForm] = useState({ packageSize: '', pricePerSession: '' });`; L24: `const [contractLoading, setContractLoading] = useState(false);`; L31: `useEffect(() => { loadCompanies(); }, []);`
- Exports: L10: `export default function CompaniesPage() {`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

### `client/src/pages/dashboard/ReceptionistDashboard.jsx`
- Imports/requires: L1: `import React from 'react';`; L2: `import { useTranslation } from 'react-i18next';`; L3: `import { useGetAdminDashboardQuery } from '../../store/api/dashboardApi';`; L4: `import { Users, AlertCircle, Clock, ArrowRight, UserPlus, QrCode, UserX, CheckCircle2 } from 'lucide-react';`; L5: `import { useNavigate } from 'react-router-dom';`; L6: `import { SkeletonCard, SkeletonListItem } from '../../components/atoms/Skeleton';`
- Main declarations/components/classes: L8: `const ReceptionistDashboard = () => {`; L209: `const QuickAction = ({ icon, label, color, onClick }) => {`; L227: `const StatCard = ({ icon, title, value, color, onClick }) => {`
- Exports: L249: `export default ReceptionistDashboard;`
- Why it exists: renders an active React screen/component and binds user actions to state/services.

## 4. Key Decisions

- Build small reusable atoms so admin/check-in pages share consistent loading, buttons, badges, modals, and inputs.
- Separate scanner, manual search, override modal, confirmation card, and queue page to keep check-in flow debuggable.
- Use UI scan locks/cooldowns before backend dedupe to avoid repeated QR events.
- Expose offline queue retry/discard actions explicitly so staff understands sync state.
- Use modal-based admin/company forms to keep workflows on one page without route sprawl.

## 5. How It Connects

Lina’s UI calls Redux thunks and services owned by the backend/domain owners. `CheckinPage` dispatches check-in and clinical thunks; `Scanner` yields QR IDs; `ManualSearch` reads patients; `OverrideModal` collects warning reasons; `StaffManagementPage` calls admin endpoints; `CompaniesPage` calls company/contract APIs.

## 6. Likely Discussion Questions

1. **Why split check-in into components?**
   - Scanner, manual search, override, and confirmation each have one responsibility and can be debugged independently.
2. **How is double scan reduced in UI?**
   - `CheckinPage` uses refs for locks, last scanned ID/time, and interaction cooldown.
3. **Why a reusable Modal?**
   - All dialogs share focus, escape, layout, and styling behavior.
4. **How does reception see offline work?**
   - `pendingSyncCount` appears as a badge linking to `QueuePage`.
5. **Why loading-aware buttons?**
   - They prevent duplicate clicks and show progress during async operations.
6. **How is bilingual UI supported?**
   - Components use `useTranslation` and shared i18n keys instead of hard-coded labels.
7. **Why include CompaniesPage in admin frontend?**
   - Reception/admin must configure billing contracts before patients/check-ins can calculate revenue.
8. **What happens on warnings?**
   - `OverrideModal` opens and check-in retries only after a reason is supplied.
9. **How are loading states shown?**
   - Skeleton and Spinner atoms provide consistent async feedback.
10. **What makes this defensible?**
   - Every user action maps to a component, service/thunk call, backend endpoint, and visible state.
