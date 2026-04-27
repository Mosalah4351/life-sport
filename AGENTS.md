<!-- GSD:project-start source:PROJECT.md -->
## Project

**Life Sport**

Life Sport is a full-stack web application that digitizes the daily operations of a physical therapy center in Egypt. It replaces paper-based patient tracking cards with a centralized MERN-stack platform serving three user roles: Admin/Receptionist, Physiotherapist, and Patient. The system covers 12 functional requirements (FR-01 through FR-12): patient registration with QR code generation, attendance check-in (QR and manual), flexible company billing contracts, admin-defined session limits, clinical note alerts, doctor visit note tracking, automated absence detection with SMS, treatment program management, an admin dashboard, and a read-only patient portal. Built with a strict MVC + Service Layer architecture (NFR-06.1), bilingual Arabic/English from day one, and deployed as a split stack: Vercel (frontend) + Render (backend, required for persistent Socket.IO and node-cron).

**Core Value:** Every check-in decrements the session balance accurately and surfaces critical clinical information to the physiotherapist — no more miscounted sessions and no more missed patient alerts.

### Constraints

- **Timeline**: 2-3 weeks — CS347 course deadline, must prioritize ruthlessly
- **Team Size**: Solo developer — entire project end-to-end
- **Tech Stack**: MERN (MongoDB Atlas, Express.js, React + Vite) — course requirement
- **Architecture**: Strict MVC + Service Layer enforced — no business logic in routes/controllers (NFR-06.1)
- **Deployment**: Vercel (frontend) + Render (backend, Frankfurt region) — split required for Socket.IO + node-cron
- **Auth**: Phone-based only (Egyptian format 010x/011x/012x/015x) — no email, no OAuth
- **Bilingual**: Arabic RTL (default) + English from day one — i18n infrastructure is in current scope
- **SMS**: Twilio integration required in current scope for absence alerts
- **Offline**: Must handle QR check-in offline with queue and sync — adds complexity
- **Scale**: Small clinic (under 200 patients) — no need for horizontal scaling yet
- **Budget**: Course project — minimize paid service usage (Twilio trial credits, Render free tier, MongoDB Atlas free tier)
- **Test Coverage**: ≥70% service layer unit tests (NFR-06.2)
- **Methodology**: Waterfall — requirements frozen per phase before development begins
<!-- GSD:project-end -->

<!-- GSD:stack-start source:research/STACK.md -->
## Technology Stack

## Recommended Stack
### Core Technologies
| Technology | Version | Purpose | Why Recommended | Confidence |
|------------|---------|---------|-----------------|------------|
| React | 18.3.1 | UI framework | Project specifies React 18. React 19 exists (19.2.5) but is a major breaking upgrade — new JSX transform, `ref` as prop, removed `forwardRef`. Given 2-3 week timeline and course constraints, React 18 is the safe, battle-tested choice. All ecosystem libraries (react-hook-form, react-i18next, react-router-dom) support 18. | HIGH |
| Vite | 5.4.x | Build tool / dev server | Project specifies Vite 5. Vite 8 exists but is a major jump (Node ≥20.19, Rolldown-based). Vite 5 is proven, stable, and widely documented for MERN projects. Fast HMR, native ESM, first-class React plugin support. | HIGH |
| Express | 4.22.1 | Backend HTTP framework | **Use Express 4, NOT 5.** Express 5.2.1 is latest but introduces breaking changes: `res.send(status)` removed, `req.param()` removed, wildcard `*` requires naming (`/*splat`), `req.body` returns `undefined` not `{}`, `res.redirect(url, status)` arg order flipped. For a 2-3 week solo project, these migration costs aren't worth it. Express 4 has every tutorial, Stack Overflow answer, and middleware compatible. | HIGH |
| Mongoose | 8.9.x | MongoDB ODM | Project specifies Mongoose 8. Mongoose 9 exists (9.5.0) but requires Node ≥20.19 and has breaking schema changes. Mongoose 8 is the sweet spot: modern async API, good TypeScript support, stable with MongoDB Atlas. | HIGH |
| MongoDB Atlas | M0 (Free Tier) | Cloud database | Free tier (512MB) is sufficient for under 200 patients. Encrypted at rest, daily automated backups, Frankfurt region for low latency to Egypt. | HIGH |
| Node.js | 20.x LTS | Runtime | Node 20 is the current LTS (supported until 2026-04, then maintenance). Required by Mongoose 8, Express 4, bcrypt 6. Node 22 is active LTS but has less ecosystem stability. | HIGH |
| Tailwind CSS | 3.4.x | Utility-first CSS | **Use Tailwind 3, NOT 4.** Tailwind 4.2.4 exists but is a complete rewrite: CSS-first config (no `tailwind.config.js`), new `@theme` directives, removed `@apply` in some contexts, different plugin system. Tailwind 3 has the `tailwind.config.js` every tutorial references, plus full RTL support via `rtl:` variants which this bilingual Arabic/English project needs. | HIGH |
### Frontend Libraries
| Library | Version | Purpose | Why / When to Use | Confidence |
|---------|---------|---------|-------------------|------------|
| @reduxjs/toolkit | 2.11.x | Global state management | Project spec. Industry standard for React. Includes Immer for immutable updates, createSlice for boilerplate reduction, RTK Query available if needed. Best for auth state, user session, alert system state. | HIGH |
| react-redux | 9.x | React bindings for Redux | Required peer dependency of RTK. Supports React 18+ and Redux 5. | HIGH |
| react-router-dom | 6.28.x | Client-side routing | **Use v6, NOT v7.** React Router v7.14.2 exists but is a Remix merger with completely different API patterns (loaders, actions, server-side). v6 is the stable SPA router the project needs — `useNavigate`, `useParams`, `Outlet`, protected routes. | HIGH |
| react-hook-form | 7.74.x | Form state management | Best DX for complex forms (patient registration, company contracts, clinical notes). Zero re-renders on input change, built-in validation, tiny bundle (12.5KB). Supports React 16-19. | HIGH |
| react-i18next | 17.0.x | React bindings for i18next | Project spec. Industry standard for React i18n. `useTranslation` hook, `Trans` component for complex markup translations, dynamic language switching. | HIGH |
| i18next | 26.0.x | Internationalization framework | Core i18n engine. react-i18next 17 requires i18next ≥26. Supports JSON translation files, namespace splitting, language detection. | HIGH |
| axios | 1.15.x | HTTP client | Interceptors for JWT token injection and refresh, request/response transform, automatic JSON serialization. Better error handling than fetch for API-heavy apps. | HIGH |
| socket.io-client | 4.8.x | Real-time WebSocket client | Matches server-side Socket.IO 4.8. Required for real-time alert push to physio/admin dashboards (EventBus → Socket.IO architecture). | HIGH |
| html5-qrcode | 2.3.8 | QR code scanning | Project spec for QR check-in. Works with browser camera API. No native dependency — web-only scanning. Last updated 2023 but stable for this use case. | MEDIUM |
| date-fns | 3.6.x | Date utility library | Tree-shakeable, immutable date functions. Better than moment.js (deprecated). Use for: attendance date formatting (Africa/Cairo timezone), session period calculations, absence detection date math. | HIGH |
| qrcode | 1.5.4 | QR code generation (server-side) | Generate QR codes for patient IDs on registration. Used on backend to create QR images/data URLs. Browser and server support. | HIGH |
### Backend Libraries
| Library | Version | Purpose | Why / When to Use | Confidence |
|---------|---------|---------|-------------------|------------|
| jsonwebtoken | 9.0.3 | JWT sign/verify | Project spec (NFR-02: JWT ≤8h). Industry standard. No newer major version — 9.x is current and stable. | HIGH |
| bcrypt | 6.0.0 | Password hashing | Project spec (NFR-02: bcrypt 10 rounds). v6 is current with Node-API (napi) for native performance. Requires node-gyp build tools on Windows — use `bcryptjs` if build issues arise. | HIGH |
| socket.io | 4.8.x | Real-time WebSocket server | Project spec for EventBus → Socket.IO alert push. Version must match socket.io-client. Persistent connection requires Render deployment (not Vercel serverless). | HIGH |
| node-cron | 4.2.x | Scheduled job runner | Project spec for daily absence detection (Africa/Cairo timezone). v4 adds TypeScript support and ESM/CJS dual output. Requires persistent process (Render, not Vercel). | HIGH |
| helmet | 8.1.x | Security HTTP headers | Project spec (NFR-02: OWASP compliance). Sets CSP, X-Frame-Options, HSTS, etc. Zero-config for most cases. Express 5 compatible but works fine with 4. | HIGH |
| cors | 2.8.6 | Cross-origin middleware | Project spec. Required because Vercel (frontend) and Render (backend) are different origins. Configure with specific Render URL, not `*`. | HIGH |
| express-mongo-sanitize | 2.2.0 | MongoDB injection prevention | Project spec (NFR-02). Strips `$` and `.` from req.body/query/params. Critical for preventing NoSQL injection attacks. Last update 2022 but still effective. | HIGH |
| express-rate-limit | 7.x | Rate limiting middleware | **Use v7, NOT v8.** v8.4.1 exists but is ESM-only (`"type": "module"`). If the project uses CJS (`require()`), v7 is the last CJS-compatible version. Prevents brute force on auth endpoints (5 failed attempts → 15min lockout). | HIGH |
| dotenv | 16.x+ | Environment variable loading | Project spec. v17 exists but adds CLI features not needed. v16 is stable and widely used. Use `dotenv.config()` at server entry point. | HIGH |
| morgan | 1.10.x | HTTP request logging | Project spec. Lightweight request logger for Express. Use `dev` format in development, `combined` in production. | HIGH |
| multer | 1.4.x | Multipart form data handling | **Use 1.x, not 2.x.** Multer 2.1.1 exists but is a breaking rewrite. 1.4.7 is the proven, documented version. Use only if file uploads are needed (QR code images, though likely not — QR is generated, not uploaded). | MEDIUM |
| twilio | 5.x | SMS API | **Use v5, NOT v6.** Twilio v6.0.0 requires Node ≥20. If on Node 18, use v5. If on Node 20+, v6 is fine. Used for absence alert SMS notifications. Twilio trial credits are free for development. | HIGH |
### Development & Testing
| Tool | Version | Purpose | Notes | Confidence |
|------|---------|---------|-------|------------|
| Jest | 29.7.x | Test runner | **Use v29, NOT v30.** Jest 30.3.0 exists but is very new (major breaking changes to test environment, transforms). v29 is the standard — stable, every tutorial targets it, `ts-jest` and `babel-jest` fully compatible. | HIGH |
| Supertest | 7.2.x | HTTP integration testing | Works with Express 4. Use for API endpoint integration tests. | HIGH |
| mongodb-memory-server | 10.x | In-memory MongoDB for tests | **Use v10, NOT v11.** v11.0.1 requires Node ≥20.19. v10 works with Node 18+. Provides real MongoDB instance for integration tests without Atlas connection. | HIGH |
| @testing-library/react | 16.x | React component testing | Industry standard. Queries by role/text/label (not implementation details). Works with React 18. | HIGH |
| @testing-library/jest-dom | 6.x | Custom DOM matchers | Adds `toBeInTheDocument()`, `toHaveTextContent()`, etc. Companion to testing-library. | HIGH |
| @testing-library/user-event | 14.x | User interaction simulation | Simulates real user events (click, type, hover). More realistic than `fireEvent`. | HIGH |
## Installation
# === SERVER ===
# Core
# Dev dependencies
# === CLIENT ===
# Core
# Tailwind (v3 with PostCSS)
# Dev dependencies
## Alternatives Considered
| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| Express 4.22 | Express 5.2 | Only if starting fresh with no timeline pressure and willing to learn the new route syntax (`/*splat`) and async error handling. For a 2-3 week course project with deadlines, Express 4 saves days of migration debugging. |
| React 18 | React 19 | Only if the project explicitly wants React 19 features (React Compiler, `use()` hook, server components). For a standard SPA, React 18 is battle-tested and all libraries are verified compatible. |
| Tailwind CSS 3 | Tailwind CSS 4 | Only if you're comfortable with CSS-first configuration (`@theme` in CSS instead of `tailwind.config.js`). Tailwind 3's config file is what every tutorial, Stack Overflow answer, and AI assistant knows. |
| React Router 6 | React Router 7 | Only if you want Remix-style loaders/actions/server-side routing. For a standard client-side SPA with protected routes, v6 is simpler and well-documented. |
| Jest 29 | Jest 30 | Only after Jest 30 stabilizes and `ts-jest`/`babel-jest` catch up. v30 is too new for a deadline project. |
| bcrypt 6 | bcryptjs 3 | If `node-gyp` native compilation fails on Windows. bcryptjs is pure JS (slower but no build step). For a small clinic with <200 patients, the performance difference is negligible. |
| express-rate-limit 7 | express-rate-limit 8 | Only if the server uses ESM (`"type": "module"` in package.json). v8 is ESM-only; v7 works with both CJS and ESM. |
| multer 1.4 | multer 2.x | Only if you need Multer major version 2's new busboy integration. 1.4 handles standard multipart uploads fine for QR code workflows. |
| Axios | Fetch API | Only if minimizing bundle size is critical. Axios provides interceptors (for JWT injection), automatic error wrapping, and request cancellation — worth the 13KB for a management app. |
| RTK (Redux Toolkit) | Zustand | Only if the project has minimal global state. This project has auth state, alert system, real-time Socket.IO updates, and multiple user roles — Redux's structure and DevTools are worth it. |
## What NOT to Use
| Avoid | Why | Use Instead |
|-------|-----|-------------|
| Express 5.x (for this project) | Breaking API changes require migration effort that eats into 2-3 week deadline. `res.send(status)` removed, wildcard syntax changed, `req.body` undefined by default. Every Stack Overflow answer and tutorial targets Express 4. | Express 4.22.1 |
| React 19.x | Removes `forwardRef` (auto ref forwarding), changes JSX transform, removes ` defaultProps`. Ecosystem libraries may have edge cases. Not worth the risk for a course deadline. | React 18.3.x |
| Tailwind CSS 4.x | Complete rewrite — CSS-first config, no `tailwind.config.js`, new `@theme` system. RTL support is different. Every tutorial and AI answer assumes v3 config. | Tailwind CSS 3.4.x |
| React Router 7.x | Merges Remix (loaders, actions, server routing). Overkill for a standard SPA. Different API patterns require learning curve. | React Router DOM 6.28.x |
| Mongoose 9.x | Requires Node ≥20.19. Breaking schema/validation changes. Mongoose 8 is stable and well-documented. | Mongoose 8.9.x |
| Vite 8.x | Requires Node ≥20.19, uses Rolldown instead of Rollup. Vite 5 is proven and matches project spec. | Vite 5.4.x |
| Jest 30.x | Major release with breaking test environment changes. Too new for production use on a deadline. | Jest 29.7.x |
| mongodb-memory-server 11.x | Requires Node ≥20.19. v10 works on Node 18+. | mongodb-memory-server 10.x |
| express-rate-limit 8.x | ESM-only (`"type": "module"`). Breaks CJS projects. v7 supports both. | express-rate-limit 7.x |
| Moment.js | Deprecated by maintainers. 230KB, mutable, no tree-shaking. | date-fns 3.x |
| `body-parser` (standalone) | Included in Express 4.16+ via `express.json()` and `express.urlencoded()`. No need for separate package. | `express.json()` / `express.urlencoded()` |
| `express-session` | Not needed — this project uses JWT, not server-side sessions. JWT is stateless and fits the Vercel+Render split deployment. | jsonwebtoken 9.x |
## Stack Patterns by Variant
- Use `bcryptjs` instead of `bcrypt` — pure JS, no `node-gyp` compilation needed
- Performance difference is negligible at <200 patients scale
- Install: `npm uninstall bcrypt && npm install bcryptjs`
- Import stays the same: `const bcrypt = require('bcryptjs')`
- Can upgrade to `express-rate-limit@8` (ESM-only)
- Must use `.js` extensions in imports or configure babel
- `node-cron` v4 supports ESM natively
- `dotenv` loading changes: `import 'dotenv/config'` instead of `require('dotenv').config()`
- Can use `mongoose@9`, `mongodb-memory-server@11`, `vite@8`
- But for this project, Node 20 LTS with the conservative versions above is the safest path
- Tailwind 3 has built-in `rtl:` and `ltr:` variants
- Configure in `tailwind.config.js`: `variants: { extend: { margin: ['rtl', 'ltr'] } }`
- Use `dir="rtl"` on `<html>` and toggle dynamically with `react-i18next` language change
## Version Compatibility
| Package A | Compatible With | Notes |
|-----------|-----------------|-------|
| react@18 | react-dom@18, react-router-dom@6, react-hook-form@7, react-i18next@17, @reduxjs/toolkit@2 | All verified — React 18 is the safe target |
| express@4.22 | cors@2.8, helmet@8, express-rate-limit@7, express-mongo-sanitize@2, morgan@1.10 | All Express 4 middleware works. Do NOT assume Express 5 compatibility. |
| socket.io@4.8 | socket.io-client@4.8 | **MUST match major.minor versions** — server and client versions should be identical |
| mongoose@8.9 | mongodb-driver@6.x (bundled) | Mongoose 8 includes its own MongoDB driver. Don't install `mongodb` separately. |
| @reduxjs/toolkit@2 | react-redux@9, redux@5 (bundled) | RTK 2 includes Redux 5. Don't install `redux` separately. |
| react-i18next@17 | i18next@26 | react-i18next 17 requires i18next ≥26.0.1 per peer dependency. |
| jest@29 | babel-jest@29, @testing-library/jest-dom@6 | Match Jest 29 ecosystem. Jest 30 has breaking changes. |
| bcrypt@6 | node-addon-api@8, node-gyp-build@4 | Requires C++ build tools on Windows. Use `bcryptjs` as fallback. |
| tailwindcss@3 | postcss@8, autoprefixer@10 | Standard PostCSS pipeline. Don't mix with Tailwind 4's LightningCSS. |
| node-cron@4 | Express 4 (no conflict) | Runs independently — just needs persistent process (Render, not Vercel) |
## Critical Deployment Architecture Note
## Sources
- npm registry (registry.npmjs.org) — all version numbers verified directly, 2026-04-27
- Express 5 Migration Guide (expressjs.com/en/guide/migrating-5.html) — Express 4→5 breaking changes documented
- PROJECT.md — project requirements, constraints, and architecture decisions
- Tailwind CSS v4 docs — CSS-first config, no tailwind.config.js
- React 19 changelog (github.com/facebook/react) — breaking changes: forwardRef removal, new JSX transform
- React Router v7 docs (remix.run) — Remix merger, loaders/actions API
- Mongoose 9 changelog (github.com/Automattic/mongoose) — Node ≥20.19 requirement
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->
## Project Skills

No project skills found. Add skills to any of: `.OpenCode/skills/`, `.agents/skills/`, `.cursor/skills/`, or `.github/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->
## GSD Workflow Enforcement

Before using edit, write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->



<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-OpenCode-profile` -- do not edit manually.
<!-- GSD:profile-end -->
