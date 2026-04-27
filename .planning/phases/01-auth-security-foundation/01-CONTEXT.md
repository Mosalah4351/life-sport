# Phase 1: Auth & Security Foundation - Context

**Gathered:** 2026-04-27
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 1 delivers secure phone-based authentication and authorization foundations: login with Egyptian phone + password, JWT issuance with refresh-token rotation, account lockout after failed attempts, role-based route protection, and security/audit middleware behavior required for safe account administration.

</domain>

<decisions>
## Implementation Decisions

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

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase scope and requirement authority
- `.planning/ROADMAP.md` — Phase 1 goal, dependency position, success criteria, and requirement mapping.
- `.planning/REQUIREMENTS.md` — canonical requirement IDs and constraints (AUTH-01..09, NFR-SEC-01/05/06/07, NFR-SCALE-03).
- `.planning/PROJECT.md` — project-level constraints that shape implementation choices (Waterfall freeze, phone-only auth context, architecture expectations).

### Project-level implementation constraints
- `PROJECT_OVERVIEW.md` — role model expectations, service-layer architecture intent, and FR-11/NFR security framing.
- `TECH_STACK.md` — security middleware/tooling constraints (JWT, bcrypt, helmet, sanitize, rate limiting, Express stack).
- `FOLDER_STRUCTURE.md` — intended module boundaries for auth services, middleware, routes, controllers, and test ownership.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- No implemented runtime code is present yet in this repo state.
- Planning docs define intended backend assets to scaffold in Phase 1: `AuthService`, `auth.middleware`, `role.guard`, `rateLimiter`, `jwt` utility.

### Established Patterns
- Strict MVC + Service Layer is mandated; business logic belongs in services, not routes/controllers.
- Security middleware chain order is expected: `cors → helmet → json → sanitize → rateLimiter → auth → routes → errorHandler`.
- Role checks are expected server-side per route, not UI-only.

### Integration Points
- Auth foundation will anchor later role-specific routing and dashboards in subsequent phases.
- Account and RBAC decisions here will constrain Phase 2+ page access and API exposure.
- Audit-log schema established here should be reusable by later admin/manual action logging requirements.

</code_context>

<specifics>
## Specific Ideas

- The user intentionally selected a non-default security/UX trade-off: login responses may distinguish wrong phone vs wrong password.
- The user selected broad audit coverage early (including lockout transitions and role/activation changes), signaling compliance-style traceability in v1.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 1-Auth & Security Foundation*
*Context gathered: 2026-04-27*