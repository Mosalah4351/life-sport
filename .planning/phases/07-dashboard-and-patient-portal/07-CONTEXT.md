# Phase 7: Dashboard & Patient Portal - Context

**Gathered:** 2026-05-01
**Status:** Ready for planning

<domain>
## Phase Boundary

This phase connects all previous backend features (attendance, clinical notes, alerts, billing) into two final user interfaces: the Admin Dashboard (a single-page operational command center) and the Patient Portal (a read-only self-service view).
</domain>

<decisions>
## Implementation Decisions

### Dashboard Layout Strategy (Admin)
- **D-01:** Priority Stack. Critical items at the top full-width (Alerts, then Zero Balance), followed by operational items (Today's Checkins), and Billing at the bottom. This ensures great mobile responsiveness and quick scanning.

### Data Refresh & Cache Strategy
- **D-02:** Unified Dashboard State. A single backend endpoint (`GET /api/dashboard`) fetches the entire payload (alerts, checkins, billing) at once. The frontend uses a unified RTK Query slice, and socket events patch this single cache to ensure perfectly synced state and avoid race conditions.

### Patient Portal Navigation
- **D-03:** Unified Scrolling Feed. A single, vertical page containing clearly separated cards (Balance at the top, then Active Treatment, Doctor Notes, and finally a short list of recent Attendance). This provides the best mobile UX by surfacing critical info instantly without requiring users to tap through tabs.

### Billing Summary Aggregation
- **D-04:** On-the-fly MongoDB Aggregation. The backend uses an aggregation pipeline to calculate the monthly billing summary per company in real-time when the admin loads the dashboard, guaranteeing 100% accurate and up-to-the-minute data.
</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase scope and requirements
- `.planning/ROADMAP.md` §Phase 7 — goal, dependencies, and success criteria
- `.planning/REQUIREMENTS.md` §Admin Dashboard — DASH-01..DASH-05, BIL-05
- `.planning/REQUIREMENTS.md` §Patient Portal — PRTL-01..PRTL-07
</canonical_refs>

<code_context>
## Existing Code Insights

- `client/src/store/api/` — existing RTK Query setup where the new unified `dashboardApi` will be added.
- `server/src/routes/` and `server/src/controllers/` — existing MVC structure for the unified `GET /api/dashboard` endpoint.
- Socket.IO client listeners are already set up from Phase 6, they will need to dispatch RTK Query cache updates.
</code_context>

<deferred>
## Deferred Ideas

- None at this time.
</deferred>
