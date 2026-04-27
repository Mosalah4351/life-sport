# Phase 1: Auth & Security Foundation - Research

**Researched:** 2026-04-27
**Domain:** Express/Mongoose authentication, JWT session management, RBAC enforcement, and API security middleware
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
### Token lifecycle
- **D-01:** Refresh tokens will be stored in Secure + HttpOnly cookies for web sessions.
- **D-02:** Login from a new device/browser keeps existing sessions active (multi-device allowed).
- **D-03:** Logout revokes only the current session’s refresh token, not all user sessions.
- **D-04:** Access tokens use a fixed 8-hour expiry in Phase 1.

### Lockout semantics
- **D-05:** Failed-attempt counter resets to zero on successful login.
- **D-06:** Locked accounts receive a generic lockout message (no sensitive detail leakage).
- **D-07:** Admin password reset clears lockout state immediately.
- **D-08:** Invalid-login responses may distinguish wrong phone vs wrong password.

### RBAC boundaries
- **D-09:** Phase 1 staff model is Admin + Physio only (no separate receptionist role yet).
- **D-10:** Protected API routes follow default-deny authorization (explicit role allowlist required).
- **D-11:** Patient role is auth-enabled only in Phase 1; no patient business API access yet.
- **D-12:** Staff account creation and all password resets are Admin-only actions.

### Audit trail scope
- **D-13:** Audit logging includes: staff account creation, password resets, role/active-status changes, and auth lock/unlock events (plus manual check-in requirement from requirements baseline).
- **D-14:** Minimum audit payload is structured: actionType, actorUserId, targetUserId (if any), timestamp, outcome, metadata, optional reason/comment.
- **D-15:** Audit log visibility in Phase 1 is Admin-only.
- **D-16:** Audit logs are retained indefinitely for v1 until a future archival policy phase.

### Claude's Discretion
No areas delegated to Claude discretion; decisions were explicitly selected.

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| AUTH-01 | User can log in with Egyptian phone number and password | Egyptian phone validation pattern with libphonenumber-js + regex gate; bcrypt password verification flow |
| AUTH-02 | System issues JWT token with role claim and 8-hour expiry | jsonwebtoken `sign`/`verify` options, explicit expiry and algorithm pinning |
| AUTH-03 | System performs refresh token rotation on every new session | Secure/HttpOnly cookie guidance (MDN), session-token storage pattern |
| AUTH-04 | Lock account after 5 failed attempts for 15 minutes | login-specific limiter pattern + DB-backed failedAttempts/lockedUntil logic |
| AUTH-05 | Redirect to role-specific dashboard | role claim design and server-side role guard mapping |
| AUTH-06 | Admin creates staff accounts | Admin-only route authorization pattern |
| AUTH-07 | Admin sets patient initial credentials | Admin-only account provisioning + hash-at-write pattern |
| AUTH-08 | Admin resets any user password | secure password reset flow with lockout reset decision support |
| AUTH-09 | All API endpoints enforce server-side RBAC | default-deny route middleware composition and per-route allowlists |
| NFR-SEC-01 | Password hashing with bcrypt min 10 rounds | bcrypt async hash/compare and rounds policy |
| NFR-SEC-05 | Role-based access on every endpoint | route-level middleware composition + default-deny enforcement |
| NFR-SEC-06 | Manual admin actions logged with user/timestamp | audit schema recommendation and immutable event logging pattern |
| NFR-SEC-07 | Protect against XSS/NoSQL injection/CSRF with Helmet + mongo-sanitize | Helmet header defaults, express-mongo-sanitize behavior/options, SameSite/HttpOnly/Secure cookie guidance |
| NFR-SCALE-03 | Reserve `branch_id` in Patient model | preserve placeholder field at model layer from day one |
</phase_requirements>

## Summary

The crux of this phase is balancing strict server-side security controls with the project’s explicit UX and operational decisions: multi-device sessions, differentiated invalid-login messaging, and admin-heavy account lifecycle control. [VERIFIED: .planning/phases/01-auth-security-foundation/01-CONTEXT.md] Consequently, planning quality will depend on a clean decomposition between authentication state (credentials, lockout, token rotation), authorization policy (default-deny RBAC), and security middleware hardening (headers, sanitization, throttling), implemented in a strict MVC+Service architecture. [VERIFIED: TECH_STACK.md] [VERIFIED: PROJECT_OVERVIEW.md]

The standard backend ecosystem for this scope remains Express + Mongoose + jsonwebtoken + bcrypt + Helmet + express-rate-limit + express-mongo-sanitize, with cookie-based refresh session handling and explicit JWT verification rules. [VERIFIED: npm registry] [CITED: https://github.com/auth0/node-jsonwebtoken/blob/master/README.md] [CITED: https://github.com/helmetjs/helmet/blob/main/README.md] [CITED: https://github.com/fiznool/express-mongo-sanitize] Planning should treat lockout as persistent account state (database fields) rather than only IP throttling, because requirement AUTH-04 is account-centric while rate limiting is request-source-centric; both are complementary controls, not substitutes. [VERIFIED: .planning/REQUIREMENTS.md] [CITED: https://context7.com/express-rate-limit/express-rate-limit/llms.txt]

A primary implementation tension is version alignment: project docs currently target Express 4.x and Mongoose 8.x, while latest npm majors are newer. [VERIFIED: TECH_STACK.md] [VERIFIED: npm registry] To minimize migration risk in Phase 1, the plan should pin the latest stable within the chosen major line (Express 4.22.1, Mongoose 8.23.1) and defer major upgrades to a dedicated hardening phase. [VERIFIED: npm registry]

**Primary recommendation:** Implement account-state auth (failedAttempts/lockedUntil + token rotation metadata) in service layer, enforce default-deny RBAC at route middleware boundary, and treat rate limiting + sanitization + headers + secure cookies as mandatory baseline middleware in app bootstrap order. [VERIFIED: .planning/REQUIREMENTS.md] [CITED: https://expressjs.com/en/guide/using-middleware.html]

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Credential verification (phone + password) | API / Backend | Database / Storage | Password hash compare and phone lookup are server trust-boundary operations. [VERIFIED: .planning/REQUIREMENTS.md] |
| JWT issuance (access + refresh lifecycle) | API / Backend | Browser / Client | Signing/rotation must happen server-side; browser only stores cookie and bearer token. [CITED: https://github.com/auth0/node-jsonwebtoken/blob/master/README.md] [CITED: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie] |
| Lockout policy after failed logins | API / Backend | Database / Storage | Lockout is user-account state, requiring persistent counters/timestamps. [VERIFIED: .planning/REQUIREMENTS.md] |
| RBAC enforcement | API / Backend | — | Requirement explicitly mandates server-side endpoint enforcement. [VERIFIED: .planning/REQUIREMENTS.md] |
| Admin account management | API / Backend | Database / Storage | Admin-only create/reset endpoints and user writes are backend responsibilities. [VERIFIED: .planning/phases/01-auth-security-foundation/01-CONTEXT.md] |
| Security middleware (helmet/sanitize/rate limiting) | API / Backend | — | Request hardening must execute before controllers in Express middleware chain. [CITED: https://expressjs.com/en/guide/using-middleware.html] |
| Role-based redirect | Browser / Client | API / Backend | Client decides destination UX, but only after server-issued role claim. [VERIFIED: .planning/REQUIREMENTS.md] |
| Audit logging of admin actions | API / Backend | Database / Storage | Audit events must be emitted from trusted write paths and persisted immutably. [VERIFIED: .planning/phases/01-auth-security-foundation/01-CONTEXT.md] |

## Project Constraints (from CLAUDE.md)

No `D:\lifesport2\CLAUDE.md` file exists, so there are no additional project-local directives beyond existing planning docs. [VERIFIED: Read error on D:\lifesport2\CLAUDE.md]

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| express | 4.22.1 | API routing and middleware pipeline | Current project baseline is Express 4.x; 4.22.1 is latest within that line for low-risk compatibility. [VERIFIED: TECH_STACK.md] [VERIFIED: npm registry] |
| mongoose | 8.23.1 | User/auth persistence and schema constraints | Project baseline is 8.x; latest stable in that major supports required schema/index patterns. [VERIFIED: TECH_STACK.md] [VERIFIED: npm registry] [CITED: https://context7.com/automattic/mongoose/llms.txt] |
| jsonwebtoken | 9.0.3 | Access/refresh JWT sign and verify | Mature Node JWT library with explicit `expiresIn` and algorithm allowlisting in verify path. [VERIFIED: npm registry] [CITED: https://github.com/auth0/node-jsonwebtoken/blob/master/README.md] |
| bcrypt | 6.0.0 | Password hashing and verification | Native bcrypt remains standard for adaptive password hashing in Node server environments. [VERIFIED: npm registry] [CITED: https://github.com/kelektiv/node.bcrypt.js/blob/master/README.md] |
| helmet | 8.1.0 | Security response headers | One-line baseline for common hardening headers in Express. [VERIFIED: npm registry] [CITED: https://github.com/helmetjs/helmet/blob/main/README.md] |
| express-rate-limit | 8.4.1 | Login throttle and abuse control | Supports login-friendly `skipSuccessfulRequests` and custom client keying. [VERIFIED: npm registry] [CITED: https://context7.com/express-rate-limit/express-rate-limit/llms.txt] |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| express-mongo-sanitize | 2.2.0 | Sanitizes `$`/`.` keys to reduce NoSQL operator injection risk | Apply globally before route handlers for body/query/params/header inputs. [VERIFIED: npm registry] [CITED: https://github.com/fiznool/express-mongo-sanitize] |
| cookie-parser | 1.4.7 | Parse incoming cookies for refresh-token verification/logout | Needed for reading cookies; not required for setting cookies. [VERIFIED: npm registry] [CITED: https://expressjs.com/en/resources/middleware/cookie-parser.html] |
| libphonenumber-js | 1.12.42 | Parse/validate Egyptian phone format robustly | Use for AUTH-01 canonical validation and normalization to E.164. [VERIFIED: npm registry] [CITED: https://www.npmjs.com/package/libphonenumber-js] |
| zod | 4.3.6 | Request payload validation for auth/admin endpoints | Use in controllers/middleware before service calls to block malformed input. [VERIFIED: npm registry] [CITED: https://context7.com/colinhacks/zod/llms.txt] |
| bcryptjs | 3.0.3 | Fallback hashing lib when native bcrypt install fails in local env | Use only as fallback; slower than native bcrypt. [VERIFIED: npm registry] [CITED: https://github.com/dcodeio/bcrypt.js/blob/main/README.md] |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| bcrypt | bcryptjs | Higher install reliability but ~30% slower, reducing effective work factor per unit time. [CITED: https://github.com/dcodeio/bcrypt.js/blob/main/README.md] |
| libphonenumber-js | regex-only validation | Regex is lighter but weaker for normalization/international consistency edge cases. [CITED: https://www.npmjs.com/package/libphonenumber-js] [ASSUMED] |

**Installation:**
```bash
npm install express@4.22.1 mongoose@8.23.1 jsonwebtoken@9.0.3 bcrypt@6.0.0 helmet@8.1.0 express-rate-limit@8.4.1 express-mongo-sanitize@2.2.0 cookie-parser@1.4.7 libphonenumber-js@1.12.42 zod@4.3.6
```

**Version verification:** [VERIFIED: npm registry]
- express 4.22.1 (published 2025-12-01T20:50:41.122Z)
- mongoose 8.23.1 (published 2026-04-23T14:59:51.050Z)
- jsonwebtoken 9.0.3 (published 2025-12-04T10:27:57.257Z)
- bcrypt 6.0.0 (published 2025-05-11T18:06:24.247Z)
- bcryptjs 3.0.3 (published 2025-11-02T22:09:43.466Z)
- helmet 8.1.0 (published 2025-03-17T19:00:46.493Z)
- express-mongo-sanitize 2.2.0 (published 2022-01-14T11:13:09.713Z)
- express-rate-limit 8.4.1 (published 2026-04-24T16:31:08.696Z)
- cookie-parser 1.4.7 (published 2024-10-08T18:26:16.210Z)
- libphonenumber-js 1.12.42 (published 2026-04-23T05:19:58.727Z)
- zod 4.3.6 (published 2026-01-22T19:14:35.382Z)

## Architecture Patterns

### System Architecture Diagram

```text
[Client Login Form]
   |
   | POST /auth/login (phone, password)
   v
[Express Route: /auth]
   -> [Validation Middleware (zod + phone parsing)]
   -> [Rate Limit Middleware (login-specific)]
   -> [AuthService.login]
        |
        +--> [User Model lookup by normalized phone]
        |       |
        |       +--> if lockedUntil > now: reject (generic lockout msg)
        |
        +--> [bcrypt.compare(password, passwordHash)]
        |       |
        |       +--> fail: increment failedAttempts, maybe set lockedUntil
        |
        +--> success: reset failedAttempts/lockedUntil
        |
        +--> issue access JWT (8h, role claim)
        +--> rotate refresh token record
        +--> set refresh cookie (Secure, HttpOnly, SameSite)
   |
   v
[Response: access token + role]
   |
   v
[Client stores access token, redirects by role]

Protected API flow:
[Request with Bearer token]
   -> [helmet/sanitize/global middleware]
   -> [auth middleware (verify JWT + algorithms)]
   -> [role guard (default-deny allowlist)]
   -> [controller/service]
   -> [audit log write for admin-sensitive actions]
```

### Recommended Project Structure
```text
server/src/
├── models/              # User, RefreshSession, AuditLog (+ branch_id reserved in Patient later)
├── services/            # AuthService + AdminAccountService + AuditService
├── middleware/          # auth.middleware, role.guard, rateLimiter, validation, errorHandler
├── routes/              # auth.routes, admin-user.routes
├── controllers/         # thin request/response adapters
├── utils/               # jwt helpers, phone normalization helpers
└── app.js               # middleware registration order and route mount
```

### Pattern 1: Account-State Lockout + Request-Rate Throttling
**What:** Combine persistent per-user lockout (`failedAttempts`, `lockedUntil`) with login endpoint limiter (`skipSuccessfulRequests`). [VERIFIED: .planning/REQUIREMENTS.md] [CITED: https://context7.com/express-rate-limit/express-rate-limit/llms.txt]
**When to use:** Always for AUTH-04-style account lockout plus brute-force mitigation.
**Example:**
```typescript
// Source: https://context7.com/express-rate-limit/express-rate-limit/llms.txt
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8'
});
```

### Pattern 2: Default-Deny RBAC Middleware
**What:** Route handlers explicitly declare allowlisted roles; missing allowlist means deny. [VERIFIED: .planning/phases/01-auth-security-foundation/01-CONTEXT.md]
**When to use:** Every protected endpoint, especially admin create/reset actions.
**Example:**
```typescript
// Source: https://expressjs.com/en/guide/using-middleware.html
router.post('/users/staff', authMiddleware, roleGuard(['admin']), adminController.createStaff);
```

### Pattern 3: JWT Verify with Explicit Algorithm Allowlist
**What:** Verify token signature and claims with explicit algorithm options. [CITED: https://github.com/auth0/node-jsonwebtoken/blob/master/README.md]
**When to use:** Every access-token verification path.
**Example:**
```typescript
// Source: https://github.com/auth0/node-jsonwebtoken/blob/master/README.md
jwt.verify(token, publicOrSecretKey, { algorithms: ['HS256'] });
```

### Pattern 4: Secure Refresh Cookie Contract
**What:** Use HttpOnly + Secure + SameSite cookie attributes for refresh token transport. [CITED: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie]
**When to use:** Refresh token issuance and rotation.
**Example:**
```typescript
// Source: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie
res.cookie('refreshToken', token, {
  httpOnly: true,
  secure: true,
  sameSite: 'lax',
  path: '/',
  maxAge: 1000 * 60 * 60 * 24 * 7
});
```

### Anti-Patterns to Avoid
- **RBAC in frontend only:** API must enforce roles server-side on every endpoint. [VERIFIED: .planning/REQUIREMENTS.md]
- **IP limiter as sole lockout mechanism:** Does not satisfy account-level lockout requirement by itself. [VERIFIED: .planning/REQUIREMENTS.md] [ASSUMED]
- **Single generic auth middleware without per-route role allowlists:** Violates default-deny decision D-10. [VERIFIED: .planning/phases/01-auth-security-foundation/01-CONTEXT.md]
- **Hashing without async flow control:** sync hashing under load can block Node event loop. [ASSUMED]

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Password hashing | Custom crypto hash scheme | bcrypt | Adaptive work factor, battle-tested behavior, standardized format. [CITED: https://github.com/kelektiv/node.bcrypt.js/blob/master/README.md] |
| JWT encoding/verification | Manual base64 + HMAC routines | jsonwebtoken | Handles claim validation and verify semantics reliably. [CITED: https://github.com/auth0/node-jsonwebtoken/blob/master/README.md] |
| Phone number parsing/normalization | Ad hoc regex-only parser | libphonenumber-js | Region-aware parsing and validity checks for Egypt use case. [CITED: https://www.npmjs.com/package/libphonenumber-js] |
| Security headers | Custom header-by-header map | helmet | Maintained baseline headers with minimal setup. [CITED: https://github.com/helmetjs/helmet/blob/main/README.md] |
| NoSQL key sanitization | Homemade recursive sanitizer | express-mongo-sanitize | Purpose-built sanitization with audited options/hooks. [CITED: https://github.com/fiznool/express-mongo-sanitize] |

**Key insight:** Auth/security failures usually emerge from edge-case handling and long-tail protocol details; maintained libraries reduce non-trivial implementation risk compared to custom security logic. [ASSUMED]

## Common Pitfalls

### Pitfall 1: Lockout Bypass via Successful Login Path Bugs
**What goes wrong:** Failed counter is not reset on success, causing unintended future lockouts. [VERIFIED: .planning/phases/01-auth-security-foundation/01-CONTEXT.md]
**Why it happens:** Success and failure state transitions are implemented in separate code paths without atomic update discipline. [ASSUMED]
**How to avoid:** Centralize login state transitions in AuthService and unit test fail→success→fail sequences.
**Warning signs:** Users report lockout despite successful prior login.

### Pitfall 2: Middleware Order Drift
**What goes wrong:** Security middleware executes after routes, neutralizing protections. [CITED: https://expressjs.com/en/guide/using-middleware.html]
**Why it happens:** App bootstrap order not treated as contract.
**How to avoid:** Freeze middleware registration order and add integration test asserting expected hardening headers/sanitize behavior.
**Warning signs:** Protected routes reachable without expected headers/sanitization.

### Pitfall 3: Refresh Token Cookie Misconfiguration
**What goes wrong:** Refresh cookies not sent or exposed to scripts due to wrong flags.
**Why it happens:** Missing `Secure`/`HttpOnly`/`SameSite` alignment with deployment context. [CITED: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie]
**How to avoid:** Environment-aware cookie config (prod secure=true) and explicit integration tests for login/refresh/logout.
**Warning signs:** Frequent unexpected logout or refresh endpoint receives no cookie.

### Pitfall 4: bcrypt Input-Length Truncation Blind Spot
**What goes wrong:** Very long UTF-8 passwords truncate at bcrypt limit, surprising users.
**Why it happens:** bcrypt max input length (72 bytes) often undocumented in app validation. [CITED: https://github.com/dcodeio/bcrypt.js/blob/main/README.md]
**How to avoid:** Validate password byte length before hashing.
**Warning signs:** Different long passwords authenticating equivalently.

## Code Examples

Verified patterns from official sources:

### JWT expiry and verification
```typescript
// Source: https://github.com/auth0/node-jsonwebtoken/blob/master/README.md
jwt.sign({ role: 'admin' }, secret, { expiresIn: '8h' });
jwt.verify(token, secret, { algorithms: ['HS256'] });
```

### Express middleware chain + terminal error handler
```typescript
// Source: https://expressjs.com/en/guide/using-middleware.html
// Source: https://expressjs.com/en/guide/error-handling.html
app.use(helmet());
app.use(mongoSanitize());
app.use('/api/auth/login', loginLimiter);
app.use('/api', authMiddleware, protectedRoutes);
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  res.status(500).json({ error: 'Internal server error' });
});
```

### Login limiter counting failed attempts only
```typescript
// Source: https://context7.com/express-rate-limit/express-rate-limit/llms.txt
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
});
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Regex-only local phone checks | Region-aware parsing/validation libraries | Ongoing ecosystem standardization [ASSUMED] | Better correctness for real-world number formats |
| Flat auth checks in controllers | Middleware + service-layer auth boundary | Widely adopted Express architecture [ASSUMED] | Improves testability and default-deny policy enforcement |
| Stateless long-lived JWT only | Access JWT + refresh rotation with cookie transport | Widely adopted modern web auth practice [ASSUMED] | Reduces replay window and improves session control |

**Deprecated/outdated:**
- Blind trust in JWT default algorithm behavior; explicit `algorithms` allowlisting in verify path is recommended. [CITED: https://github.com/auth0/node-jsonwebtoken/blob/master/README.md]

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Regex-only phone validation is materially weaker than libphonenumber-js for Egyptian production inputs | Standard Stack / Alternatives | Could add unnecessary dependency or overstate regex weakness |
| A2 | IP-based throttling alone cannot satisfy AUTH-04 account lockout semantics | Anti-Patterns to Avoid | Could over-constrain implementation if requirement interpretation differs |
| A3 | Sync bcrypt hashing would be problematic under expected load | Anti-Patterns to Avoid | Could prioritize optimization prematurely for small deployment |
| A4 | Current approach timelines in State of the Art represent broad ecosystem evolution | State of the Art | Historical framing could be imprecise without dated primary sources |

## Open Questions

1. **Should invalid-login differentiation (D-08) be globally enabled or restricted to trusted internal network contexts?**
   - What we know: D-08 allows differentiation; D-06 requires generic lockout messaging. [VERIFIED: .planning/phases/01-auth-security-foundation/01-CONTEXT.md]
   - What's unclear: Final policy for external-facing deployments.
   - Recommendation: Keep differentiation behind a feature flag defaulting to OFF in production.

2. **Refresh-session persistence model (single collection vs embedded user sessions) for D-02/D-03?**
   - What we know: Multi-device allowed; logout revokes current session only. [VERIFIED: .planning/phases/01-auth-security-foundation/01-CONTEXT.md]
   - What's unclear: Preferred data model for cleanup/query patterns.
   - Recommendation: Use dedicated RefreshSession collection keyed by userId + sessionId + revokedAt for clarity and auditability.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| node | Backend runtime | ✓ | v24.14.0 | — |
| npm | Package install/scripts | ✓ | 11.9.0 | — |
| python3 | Native module build chain edge cases (bcrypt on some setups) | ✗ | — | Use bcryptjs fallback for local dev only |
| docker | Optional local infra/dev parity | ✓ | 29.1.3 | Run services directly without Docker |
| mongosh/mongo CLI | Local DB admin scripting | ✗ | — | Use app connection and Atlas UI |

**Missing dependencies with no fallback:**
- None for Phase 1 planning/execution baseline.

**Missing dependencies with fallback:**
- python3 missing; bcryptjs fallback remains viable for local setup if native bcrypt build fails.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Jest + Supertest + MongoDB Memory Server [VERIFIED: TECH_STACK.md] |
| Config file | none detected in repository yet — see Wave 0 [VERIFIED: Glob scan for test config files] |
| Quick run command | `npm test -- auth` [ASSUMED] |
| Full suite command | `npm test` [ASSUMED] |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AUTH-01 | Egyptian phone + password login success/failure paths | integration | `npm test -- auth.flow` | ❌ Wave 0 |
| AUTH-02 | JWT includes role and 8h expiry | unit | `npm test -- AuthService.token` | ❌ Wave 0 |
| AUTH-03 | Refresh token rotation per new session | integration | `npm test -- auth.refresh` | ❌ Wave 0 |
| AUTH-04 | 5 failed attempts triggers 15-min lockout | integration | `npm test -- auth.lockout` | ❌ Wave 0 |
| AUTH-05 | Role-specific post-login behavior contract | unit/integration | `npm test -- auth.role-redirect-contract` | ❌ Wave 0 |
| AUTH-06 | Admin-only staff account creation | integration | `npm test -- admin.users.create` | ❌ Wave 0 |
| AUTH-07 | Admin sets patient initial credentials | integration | `npm test -- admin.users.patient-init` | ❌ Wave 0 |
| AUTH-08 | Admin reset password + lockout clear | integration | `npm test -- admin.users.reset-password` | ❌ Wave 0 |
| AUTH-09 | Server-side RBAC denies unauthorized roles | integration | `npm test -- rbac.guard` | ❌ Wave 0 |
| NFR-SEC-01 | bcrypt hash and compare flow | unit | `npm test -- AuthService.password` | ❌ Wave 0 |
| NFR-SEC-05 | RBAC middleware on protected endpoints | integration | `npm test -- rbac.guard` | ❌ Wave 0 |
| NFR-SEC-06 | Audit log emitted with actor/action/timestamp | integration | `npm test -- audit.admin-actions` | ❌ Wave 0 |
| NFR-SEC-07 | Helmet/sanitize/rate-limit protections active | integration | `npm test -- security.middleware` | ❌ Wave 0 |
| NFR-SCALE-03 | `branch_id` reserved in model contract | unit | `npm test -- patient.model.branch-id` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `npm test -- auth` [ASSUMED]
- **Per wave merge:** `npm test` [ASSUMED]
- **Phase gate:** Full suite green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `server/package.json` + test scripts — foundational test command contract
- [ ] `tests/integration/auth.flow.test.js` — covers AUTH-01/02/03/04/09
- [ ] `tests/unit/AuthService.test.js` — covers NFR-SEC-01
- [ ] `tests/integration/admin-authz.test.js` — covers AUTH-06/07/08 + NFR-SEC-05
- [ ] `tests/integration/security-middleware.test.js` — covers NFR-SEC-07
- [ ] `tests/integration/audit-log.test.js` — covers NFR-SEC-06
- [ ] Framework install: `npm install -D jest supertest mongodb-memory-server`

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | bcrypt password verification + lockout + phone validation |
| V3 Session Management | yes | JWT access token + refresh rotation in Secure/HttpOnly cookie |
| V4 Access Control | yes | default-deny role guard middleware per route |
| V5 Input Validation | yes | zod request schema validation + phone normalization |
| V6 Cryptography | yes | bcrypt for password hashing, JWT signing with explicit algorithm policy |

### Known Threat Patterns for Express + JWT + Mongo Stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Credential stuffing/brute-force login | Denial of Service / Elevation of Privilege | express-rate-limit on login + account lockout counters |
| JWT tampering or alg confusion | Tampering | verify with explicit `algorithms` allowlist |
| NoSQL operator injection (`$where`, dotted keys) | Tampering | express-mongo-sanitize before route handlers |
| XSS-assisted token theft | Information Disclosure | HttpOnly cookies for refresh tokens + Helmet headers |
| Broken access control on admin endpoints | Elevation of Privilege | default-deny RBAC middleware and integration tests |
| Missing auditability for privileged actions | Repudiation | structured immutable audit events with actor/target/timestamp |

## Sources

### Primary (HIGH confidence)
- /auth0/node-jsonwebtoken — sign/verify options, expiry handling, algorithm allowlist [CITED: https://github.com/auth0/node-jsonwebtoken/blob/master/README.md]
- /express-rate-limit/express-rate-limit — login limiter patterns (`skipSuccessfulRequests`, key generator) [CITED: https://context7.com/express-rate-limit/express-rate-limit/llms.txt]
- /helmetjs/helmet — default security header middleware behavior [CITED: https://github.com/helmetjs/helmet/blob/main/README.md]
- npm registry (`npm view`) — package versions and publish dates [VERIFIED: npm registry]
- .planning/REQUIREMENTS.md and 01-CONTEXT.md — requirement and locked decision authority [VERIFIED: local planning docs]

### Secondary (MEDIUM confidence)
- Express middleware and error handling guides [CITED: https://expressjs.com/en/guide/using-middleware.html] [CITED: https://expressjs.com/en/guide/error-handling.html]
- cookie-parser middleware docs [CITED: https://expressjs.com/en/resources/middleware/cookie-parser.html]
- MDN Set-Cookie reference [CITED: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie]
- express-mongo-sanitize README details [CITED: https://github.com/fiznool/express-mongo-sanitize]

### Tertiary (LOW confidence)
- None

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - versions validated from npm; auth middleware behaviors cited from official docs.
- Architecture: HIGH - directly constrained by locked decisions + requirements and Express official middleware model.
- Pitfalls: MEDIUM - some are documented; some depend on operational implementation details and are marked with assumptions.

**Research date:** 2026-04-27
**Valid until:** 2026-05-27
