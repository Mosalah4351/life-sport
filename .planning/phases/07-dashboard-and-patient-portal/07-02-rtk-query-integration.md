---
wave: 2
depends_on:
  - 07-01-dashboard-api.md
files_modified:
  - client/src/store/api/dashboardApi.js
  - client/src/store/index.js
  - client/src/store/slices/clinicalSlice.js
  - client/src/store/slices/alertSlice.js
autonomous: true
---

# Plan: Phase 7 Frontend - RTK Query & Cache Synchronization

<threat_model>
| Threat ID | Component | Vulnerability | Mitigation | Severity |
|-----------|-----------|---------------|------------|----------|
| T-07-04 | RTK Query | Sensitive data in cache | Ensure `selectAuth` logic correctly clears cache on logout. | Medium |
| T-07-05 | Socket | Unauthenticated events | Backend already validates socket connection; frontend should only patch cache if authenticated. | Low |
</threat_model>

This plan introduces RTK Query for the unified dashboard and implements real-time cache patching using Socket.IO events.

## Tasks

<task>
<read_first>
- client/src/store/index.js
</read_first>
<action>
Create `client/src/store/api/dashboardApi.js`.
Initialize `createApi` with `fetchBaseQuery` using the base URL and JWT headers.
Define `getAdminDashboard` and `getPortalData` endpoints.
Add tags for cache invalidation if needed (e.g., 'Dashboard').
</action>
<acceptance_criteria>
- `client/src/store/api/dashboardApi.js` exists and exports `dashboardApi`.
- `getAdminDashboard` and `getPortalData` endpoints are defined.
- `fetchBaseQuery` correctly retrieves the token from `localStorage` or `auth` state.
</acceptance_criteria>
</task>

<task>
<read_first>
- client/src/store/index.js
</read_first>
<action>
Update `client/src/store/index.js` to include the `dashboardApi` reducer and middleware.
</action>
<acceptance_criteria>
- `client/src/store/index.js` includes `[dashboardApi.reducerPath]: dashboardApi.reducer`.
- `middleware` includes `dashboardApi.middleware`.
</acceptance_criteria>
</task>

<task>
<read_first>
- client/src/services/socket.js (if exists)
- client/src/store/api/dashboardApi.js
</read_first>
<action>
Implement real-time cache patching.
In a central service or within the `dashboardApi` (using `onCacheEntryAdded`), subscribe to Socket.IO events:
- `check_in_recorded` → patch `getAdminDashboard` checkIns list.
- `alert_created` → patch `getAdminDashboard` alerts list.
- `balance_updated` → patch `getAdminDashboard` zeroBalance list and billing if applicable.
</action>
<acceptance_criteria>
- RTK Query cache is updated optimistically/manually on socket events.
- UI reflects new check-ins and alerts without full refetch.
</acceptance_criteria>
</task>

## Verification

### Automated Tests
- Verify `dashboardApi` integration in the Redux store.

### Manual Verification
1. Open Admin Dashboard (placeholder component).
2. Trigger a check-in from another device/tab.
3. The dashboard list should update automatically via socket + RTK patch.
