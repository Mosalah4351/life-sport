# Phase 1: Auth & Security Foundation - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-27
**Phase:** 1-Auth & Security Foundation
**Areas discussed:** Token lifecycle, Lockout semantics, RBAC boundaries, Audit trail scope

---

## Token lifecycle

| Option | Description | Selected |
|--------|-------------|----------|
| HttpOnly cookie (Recommended) | Store refresh token in Secure + HttpOnly cookie with SameSite policy; strongest default against token theft via JavaScript/XSS. | ✓ |
| Client storage | Return refresh token in API response and store in localStorage/sessionStorage; simpler but weaker security posture. | |
| Server session only | Keep refresh state strictly server-side and use opaque session IDs; strongest control but adds session store complexity. | |

**User's choice:** HttpOnly cookie (Recommended)
**Notes:** Cookie-based refresh storage locked for Phase 1.

| Option | Description | Selected |
|--------|-------------|----------|
| Allow multi-device (Recommended) | Keep existing sessions valid and issue a new device/session token pair; users can stay logged in on multiple devices. | ✓ |
| Single active session | Invalidate all previous refresh tokens at new login; only latest session remains active. | |
| Per-role policy | Admins/physios single-session, patients multi-device; stricter for staff accounts. | |

**User's choice:** Allow multi-device (Recommended)
**Notes:** Multi-device sessions allowed in v1.

| Option | Description | Selected |
|--------|-------------|----------|
| Current session only (Recommended) | Logout revokes only the calling device/session token; other sessions remain active until they expire or are revoked. | ✓ |
| Logout all sessions | Any logout revokes all refresh tokens for that user across all devices. | |
| Ask at logout | Expose two actions in UI: logout current session or logout all sessions. | |

**User's choice:** Current session only (Recommended)
**Notes:** Logout behavior scoped to current session.

| Option | Description | Selected |
|--------|-------------|----------|
| 8 hours fixed (Recommended) | Aligns directly with AUTH-02/NFR-SEC-02 and keeps session behavior simple for first implementation. | ✓ |
| Role-based expiry | Use shorter expiry for admin/physio and longer for patient sessions. | |
| Short access + frequent refresh | Use short-lived access tokens (e.g., 15–30 min) and rely heavily on refresh flow. | |

**User's choice:** 8 hours fixed (Recommended)
**Notes:** Fixed access-token expiry confirmed.

---

## Lockout semantics

| Option | Description | Selected |
|--------|-------------|----------|
| On successful login (Recommended) | Counter resets immediately after a valid login; aligns with common lockout behavior and avoids stale penalties. | ✓ |
| Time-window decay | Attempts decay automatically after a fixed period even without successful login. | |
| Admin reset only | Failed-attempt count persists until admin password reset/unlock action. | |

**User's choice:** On successful login (Recommended)
**Notes:** Counter reset behavior locked.

| Option | Description | Selected |
|--------|-------------|----------|
| Generic lockout message (Recommended) | Return a safe, non-enumerating message like "Account temporarily locked. Try again later." without exposing sensitive account details. | ✓ |
| Remaining lockout time | Include exact remaining minutes/seconds to improve UX, with slightly more information exposure. | |
| Minimal unauthorized | Always return generic unauthorized response even when locked. | |

**User's choice:** Generic lockout message (Recommended)
**Notes:** Lockout response should stay generic.

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, clear lockout (Recommended) | Reset operation unlocks account and clears failed-attempt metadata to avoid post-reset lock confusion. | ✓ |
| No, keep timer | Password reset changes credentials but lock timer must still expire naturally. | |
| Configurable by admin | Admin chooses clear-lockout toggle during reset action. | |

**User's choice:** Yes, clear lockout (Recommended)
**Notes:** Password reset doubles as unlock.

| Option | Description | Selected |
|--------|-------------|----------|
| No distinction (Recommended) | Use one generic invalid-credentials message to reduce account enumeration risk. | |
| Distinguish errors | Return different messages for unknown phone and wrong password for clearer user feedback. | ✓ |
| Internal logs only | Keep user-facing message generic but log internal reason for support/audit. | |

**User's choice:** Distinguish errors
**Notes:** User intentionally chose a UX-forward path over stricter anti-enumeration default.

---

## RBAC boundaries

| Option | Description | Selected |
|--------|-------------|----------|
| Admin + Physio only (Recommended) | Implement only roles required by phase scope now; map receptionist under admin permissions until later phase needs separation. | ✓ |
| Admin + Reception + Physio | Introduce separate receptionist role now with custom permissions. | |
| Full 4-role model | Admin, reception, physio, patient all with distinct permission sets immediately. | |

**User's choice:** Admin + Physio only (Recommended)
**Notes:** Staff role model constrained for Phase 1.

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, default-deny (Recommended) | Safer baseline: every protected route requires explicit role allowlist; prevents accidental exposure. | ✓ |
| Mixed approach | Default-deny for sensitive routes only; others rely on auth-only checks. | |
| Auth-only initially | Require authentication in phase 1, add strict per-route role checks later. | |

**User's choice:** Yes, default-deny (Recommended)
**Notes:** Explicit role allowlisting required for protected routes.

| Option | Description | Selected |
|--------|-------------|----------|
| Auth only, no app APIs (Recommended) | Patient can authenticate but business endpoints remain staff-only until portal phase; prevents premature data exposure. | ✓ |
| Read own profile basics | Allow minimal patient self-read endpoints now. | |
| Full future patient scope | Enable patient portal-related reads now even before portal phase. | |

**User's choice:** Auth only, no app APIs (Recommended)
**Notes:** Patient role not yet granted business endpoint access.

| Option | Description | Selected |
|--------|-------------|----------|
| Admin only (Recommended) | Matches AUTH-06/AUTH-08 and keeps account administration centralized. | ✓ |
| Admin + Physio | Permit physio to create/reset selected accounts for operational flexibility. | |
| Role-scoped delegation | Admin controls admin accounts; physio can manage patient credentials only. | |

**User's choice:** Admin only (Recommended)
**Notes:** Account lifecycle operations stay centralized under admin.

---

## Audit trail scope

| Option | Description | Selected |
|--------|-------------|----------|
| Staff account create | Log actor, target role/phone, timestamp, outcome for AUTH-06. | ✓ |
| Password reset | Log actor, target user, timestamp, outcome for AUTH-08. | ✓ |
| Role/active change | Log any user-role or activation-status changes if exposed in phase scope. | ✓ |
| Auth lockout events | Log lock/unlock transitions triggered by failed attempts or admin reset. | ✓ |

**User's choice:** Staff account create, Password reset, Role/active change, Auth lockout events
**Notes:** User selected full audit coverage set.

| Option | Description | Selected |
|--------|-------------|----------|
| Structured + reason (Recommended) | actionType, actorUserId, targetUserId (if any), timestamp, outcome, metadata, and optional reason/comment field. | ✓ |
| Minimal core only | actionType, actorUserId, targetUserId, timestamp only. | |
| Verbose snapshots | Store before/after object snapshots for all audited actions. | |

**User's choice:** Structured + reason (Recommended)
**Notes:** Audit schema should include reason/comment support from day one.

| Option | Description | Selected |
|--------|-------------|----------|
| Admin only (Recommended) | Keep audit-log read access restricted to admin role for sensitive security operations. | ✓ |
| Admin + Physio | Allow physio read access for operational transparency. | |
| No UI yet | Store logs now for backend/security use; expose audit-log UI in a later phase. | |

**User's choice:** Admin only (Recommended)
**Notes:** Audit read access remains tightly scoped.

| Option | Description | Selected |
|--------|-------------|----------|
| Keep indefinitely for v1 (Recommended) | Retain all audit events in v1; define pruning/archival policy in a future phase. | ✓ |
| 12 months | Keep one year of audit data then prune. | |
| 3 years | Align with longer historical retention windows from attendance scaling targets. | |

**User's choice:** Keep indefinitely for v1 (Recommended)
**Notes:** Retention policy deferred; no pruning in Phase 1.

---

## Claude's Discretion

None.

## Deferred Ideas

None.