# Discussion Guide — Yehia

## 1. Overview

**Role:** Database · QA · DevOps

Yehia owns dependency/configuration hygiene, bilingual setup, database connection reliability, and root project documentation artifacts. His area makes the system installable, buildable, deployable, and explainable with consistent configuration and verification evidence.

## 2. Files Owned

- `AGENTS.md`
- `AUDIT-REPORT.md`
- `DEVIN_FIXES.md`
- `FOLDER_STRUCTURE.md`
- `PROJECT_OVERVIEW.md`
- `REQUIREMENTS.md`
- `SECURITY.md`
- `TECH_STACK.md`
- `client/eslint.config.js`
- `client/index.html`
- `client/package-lock.json`
- `client/package.json`
- `client/postcss.config.js`
- `client/public/vite.svg`
- `client/tailwind.config.js`
- `client/vite.config.js`
- `client/src/i18n/index.js`
- `client/src/i18n/locales/ar.json`
- `client/src/i18n/locales/en.json`
- `server/.env.example`
- `server/package-lock.json`
- `server/package.json`
- `server/src/config/database.js`

## 3. Line-by-Line Walkthrough

Walkthroughs are organized by meaningful code blocks: imports/requires, constants/config/schema, functions/classes/components/routes/hooks, exports, and the reason each block exists. Line references point to the exact source locations to discuss in a viva.

### `AGENTS.md`
- Root documentation artifact preserved by cleanup rules and used as project evidence.
- Main headings: L2: `## Project`; L10: `### Constraints`; L28: `## Technology Stack`; L30: `## Recommended Stack`; L31: `### Core Technologies`; L41: `### Frontend Libraries`; L55: `### Backend Libraries`; L70: `### Development & Testing`; L79: `## Installation`; L80: `# === SERVER ===`; L81: `# Core`; L82: `# Dev dependencies`; L83: `# === CLIENT ===`; L84: `# Core`

### `AUDIT-REPORT.md`
- Root documentation artifact preserved by cleanup rules and used as project evidence.
- Main headings: L1: `# Life Sport — Full Codebase Audit Report`; L9: `## 1. REQUIREMENT TRACEABILITY (FR-01 through FR-12)`; L11: `### AUTH (FR-01): Authentication & Authorization — AUTH-01 to AUTH-09`; L25: `### PAT (FR-02): Patient Management — PAT-01 to PAT-12`; L42: `### CHK (FR-03): Attendance & Check-in — CHK-01 to CHK-10`; L57: `### BIL (FR-04): Company & Billing — BIL-01 to BIL-05`; L67: `### CLN (FR-06): Clinical Notes — CLN-01 to CLN-04`; L76: `### DOC (FR-08): Doctor Visit Notes — DOC-01 to DOC-05`; L86: `### TRT (FR-09): Treatment Program — TRT-01 to TRT-03`; L94: `### ABS (FR-10): Absence Detection — ABS-01 to ABS-06`; L105: `### RTL (FR-11): Real-Time Alerts — RTL-01 to RTL-03`; L113: `### DASH (FR-11): Admin Dashboard — DASH-01 to DASH-05`; L123: `### PRTL (FR-12): Patient Portal — PRTL-01 to PRTL-07`; L137: `## 2. ROLE-BASED USER JOURNEY ANALYSIS`

### `DEVIN_FIXES.md`
- Root documentation artifact preserved by cleanup rules and used as project evidence.
- Main headings: L1: `# COMPREHENSIVE CODEBASE AUDIT: Life Sport`; L3: `## Executive Summary`; L13: `## SECTION 1: BUGS (Must Fix)`; L15: `### BUG-01: Receptionist has no dashboard (lands on check-in page with no context)`; L20: `### BUG-02: CompaniesPage Modal uses wrong prop name`; L25: `### BUG-03: CheckinService emits full patient object instead of ID`; L30: `### BUG-04: Patient schedule data mismatch between registration and profile`; L36: `### BUG-05: DashboardApi `setupRealtimeDashboard` emits join event to wrong room`; L41: `### BUG-06: Absence detection timezone inconsistency`; L47: `### BUG-07: `sessionBalance` can go negative`; L52: `### BUG-08: `req.user.id` vs `req.user._id` inconsistency`; L58: `## SECTION 2: SECURITY ISSUES`; L60: `### SEC-01: No input validation on most endpoints (HIGH)`; L66: `### SEC-02: No rate limiting on sensitive operations (MEDIUM)`

### `FOLDER_STRUCTURE.md`
- Root documentation artifact preserved by cleanup rules and used as project evidence.
- Main headings: L1: `# FOLDER_STRUCTURE — Life Sport`; L2: `## Full Project Directory with Member Ownership`; L3: `### CS347 | MSA University 2026`; L229: `## Ownership Summary`

### `PROJECT_OVERVIEW.md`
- Root documentation artifact preserved by cleanup rules and used as project evidence.
- Main headings: L1: `# PROJECT_OVERVIEW.md — Life Sport`; L2: `## System Overview and Design Reference`; L3: `### CS347 | MSA University 2026`; L7: `## 1. What Is Life Sport?`; L15: `## 2. Problem → Solution`; L30: `## 3. User Roles`; L40: `## 4. Core Features`; L42: `### FR-01 — Patient Registration`; L45: `### FR-02 — QR Code Check-in`; L48: `### FR-03 — Manual Check-in`; L51: `### FR-04 — Company Contract Management`; L54: `### FR-05 — Session Balance and Admin-Defined Limits`; L57: `### FR-06 — Clinical Notes (Internal)`; L60: `### FR-07 — Absence Detector`

### `REQUIREMENTS.md`
- Root documentation artifact preserved by cleanup rules and used as project evidence.
- Main headings: L1: `# Life Sport — Requirements Specification`; L2: `## All Functional and Non-Functional Requirements`; L3: `### CS347 | MSA University | 2026`; L9: `## Functional Requirements`; L13: `### FR-01: Patient Registration`; L30: `### FR-02: QR Code Attendance Check-in`; L47: `### FR-03: Manual Attendance Check-in`; L63: `### FR-04: Company Contract Management`; L80: `### FR-05: Session Balance and Limit Management`; L97: `### FR-06: Clinical Notes Dashboard Alerts`; L113: `### FR-07: Consecutive Absence Alert`; L129: `### FR-08: Doctor Visit Notes`; L147: `### FR-09: Treatment Program Management`; L162: `### FR-10: Admin Dashboard`

### `SECURITY.md`
- Root documentation artifact preserved by cleanup rules and used as project evidence.
- Main headings: L1: `# Project Security Audit Log`; L5: `## Phase 5: Clinical Features`

### `TECH_STACK.md`
- Root documentation artifact preserved by cleanup rules and used as project evidence.
- Main headings: L1: `# TECH_STACK.md — Life Sport`; L2: `## Full Technology Stack Reference`; L3: `### CS347 | MSA University 2026`; L7: `## 1. Frontend`; L26: `## 2. Backend`; L47: `## 3. Database`; L55: `### Key Collections`; L70: `## 4. DevOps & Deployment`; L87: `### Render Configuration (`render.yaml`)`; L106: `### Vercel Configuration (`client/vercel.json`)`; L118: `## 5. Testing`; L129: `## 6. OOP Architecture`; L133: `### Class Hierarchy`; L157: `### BaseService Example`

### `client/eslint.config.js`
- Imports/requires: L1: `import js from '@eslint/js'`; L2: `import globals from 'globals'`; L3: `import react from 'eslint-plugin-react'`; L4: `import reactHooks from 'eslint-plugin-react-hooks'`; L5: `import reactRefresh from 'eslint-plugin-react-refresh'`
- Exports: L7: `export default [`

### `client/index.html`
- HTML entry shell (16 lines): declares metadata, root element, favicon, and module script.
- The favicon line references `/vite.svg`; the script line loads `/src/main.jsx`.

### `client/package-lock.json`
- Lockfile: pins the exact dependency tree for `client`.
- Integrity entries prevent accidental dependency drift across machines/deploys.

### `client/package.json`
- Package manifest: declares scripts and dependencies for this app boundary.
- Scripts: `dev`, `build`, `lint`, `preview`.
- Runtime dependencies include: `@date-fns/tz`, `@reduxjs/toolkit`, `axios`, `date-fns`, `dexie`, `framer-motion`, `html5-qrcode`, `i18next`, `i18next-browser-languagedetector`, `lucide-react`, `react`, `react-dom`, `react-hook-form`, `react-i18next`.
- Development dependencies include: `@eslint/js`, `@types/react`, `@types/react-dom`, `@vitejs/plugin-react`, `autoprefixer`, `eslint`, `eslint-plugin-react`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `globals`, `postcss`, `tailwindcss`, `vite`.

### `client/postcss.config.js`
- Exports: L1: `export default {`

### `client/public/vite.svg`
- Static SVG asset (1 lines) served by Vite/public assets and referenced by HTML.

### `client/tailwind.config.js`
- Exports: L2: `export default {`

### `client/vite.config.js`
- Imports/requires: L1: `import { defineConfig } from 'vite'`; L2: `import react from '@vitejs/plugin-react'`
- Exports: L5: `export default defineConfig({`

### `client/src/i18n/index.js`
- Imports/requires: L1: `import i18n from 'i18next';`; L2: `import { initReactI18next } from 'react-i18next';`; L3: `import LanguageDetector from 'i18next-browser-languagedetector';`; L5: `import ar from './locales/ar.json';`; L6: `import en from './locales/en.json';`
- Main declarations/components/classes: L28: `const setDir = (lng) => {`
- Exports: L39: `export default i18n;`
- Why it exists: application entry/composition file required at runtime.

### `client/src/i18n/locales/ar.json`
- Locale JSON: top-level namespaces are `app`, `nav`, `alerts`, `auth`, `common`, `patients`, `companies`, `balance`, `language`, `checkins`, `clinical`, `dashboard`, `portal`, `roles`, `staff`.
- Each key maps stable UI identifiers to visible Arabic/English text consumed by `useTranslation`.

### `client/src/i18n/locales/en.json`
- Locale JSON: top-level namespaces are `app`, `nav`, `alerts`, `auth`, `common`, `patients`, `companies`, `balance`, `language`, `checkins`, `clinical`, `dashboard`, `portal`, `roles`, `staff`.
- Each key maps stable UI identifiers to visible Arabic/English text consumed by `useTranslation`.

### `server/.env.example`
- Keys present: PORT, HOST, NODE_ENV, MONGODB_URI, JWT_SECRET, FRONTEND_URL, TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER. Values are intentionally not repeated.
- Why it exists: these keys are loaded by Vite or dotenv and affect runtime connectivity/security.

### `server/package-lock.json`
- Lockfile: pins the exact dependency tree for `server`.
- Integrity entries prevent accidental dependency drift across machines/deploys.

### `server/package.json`
- Package manifest: declares scripts and dependencies for this app boundary.
- Scripts: `start`, `dev`, `test`, `test:watch`, `test:unit`, `test:integration`, `lint`, `seed`.
- Runtime dependencies include: `bcryptjs`, `cookie-parser`, `cors`, `date-fns`, `date-fns-tz`, `dotenv`, `express`, `express-mongo-sanitize`, `express-rate-limit`, `helmet`, `jsonwebtoken`, `libphonenumber-js`, `mongoose`, `morgan`.
- Development dependencies include: `@faker-js/faker`, `@testing-library/jest-dom`, `@testing-library/react`, `cookie-signature`, `eslint`, `jest`, `mongodb-memory-server`, `nodemon`, `should`, `supertest`.

### `server/src/config/database.js`
- Imports/requires: L1: `const mongoose = require('mongoose');`; L2: `const logger = require('../utils/logger');`
- Main declarations/components/classes: L4: `const connectDB = async () => {`
- Exports: L34: `module.exports = connectDB;`

## 4. Key Decisions

- Keep client and server manifests separate because frontend and backend deploy separately.
- Use lockfiles for reproducible university/demo installs.
- Keep Vite/Tailwind/PostCSS/ESLint configs explicit so build/style behavior is explainable.
- Initialize i18n centrally and switch document direction for Arabic RTL and English LTR.
- Fail fast on MongoDB connection errors so the backend does not run half-connected.

## 5. How It Connects

Vite loads `index.html` and `main.jsx`, Tailwind scans frontend source, ESLint checks client code, package files install dependencies, i18n resources serve every translated label, `database.js` connects server models/services to MongoDB, and root docs explain requirements, security, stack, structure, and audit history.

## 6. Likely Discussion Questions

1. **Why separate client/server package files?**
   - The frontend and backend deploy separately and have different dependencies/scripts/runtime environments.
2. **Why keep lockfiles?**
   - They make dependency installation reproducible for demos, CI, and teammates.
3. **What does Vite config do?**
   - It enables React and proxies `/api` plus Socket.IO in local development.
4. **How does Tailwind scan files?**
   - `tailwind.config.js` points content scanning at frontend HTML and source files.
5. **How is RTL handled?**
   - `i18n/index.js` sets document direction to `rtl` for Arabic and `ltr` for English.
6. **Why keep `.env.example`?**
   - It documents required deployment variables without exposing secret values.
7. **What if MongoDB fails?**
   - `database.js` logs the error and exits so the backend is not half-running.
8. **Why root Markdown docs?**
   - They are project evidence for requirements, architecture, stack, security, and audit history.
9. **Why preserve favicon?**
   - `client/index.html` references `/vite.svg`, so deleting it would create a broken asset request.
10. **How does QA connect to domain tests?**
   - Domain owners document behavior; Yehia owns the install/build/config foundation that makes verification executable.
