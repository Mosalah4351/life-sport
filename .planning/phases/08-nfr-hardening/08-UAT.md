# Phase 8: NFR Hardening - UAT (User Acceptance Testing)

## UAT-01: Performance Baseline
- **Goal**: Verify core speed targets.
- **Steps**:
    1. Open Chrome DevTools -> Performance.
    2. Perform a QR Check-in.
    3. Measure time from "Scan Success" to "Balance Updated" in UI.
- **Pass Criteria**: Total processing time ≤ 1.5s.
- **Status**: [ ] PENDING

## UAT-02: Dashboard Load Speed
- **Goal**: Verify dashboard responsiveness under load.
- **Steps**:
    1. Run `mega-seed.js` (5,000 patients).
    2. Refresh the Admin Dashboard.
    3. Measure time until all 4 KPI cards and activity feed are interactive.
- **Pass Criteria**: Load time ≤ 2.0s.
- **Status**: [ ] PENDING

## UAT-03: Scalability Stress Test
- **Goal**: Verify UI smoothness with thousands of records.
- **Steps**:
    1. Scroll through the "Recent Activity" feed and "Refill Queue" with 5,000 patients in DB.
    2. Open a random patient profile from search.
- **Pass Criteria**: No visible lag (60fps scrolling) and profile loads in ≤ 1s.
- **Status**: [ ] PENDING

## UAT-04: Offline Resilience
- **Goal**: Verify local queueing and atomic sync.
- **Steps**:
    1. Disconnect network.
    2. Perform 3 manual check-ins.
    3. Reconnect network.
    4. Verify check-ins appear in DB and balance is decremented exactly 3 times.
- **Pass Criteria**: All check-ins sync correctly without duplication or balance mismatch.
- **Status**: [ ] PENDING

## UAT-05: Maintenance & Docs
- **Goal**: Verify code quality and documentation.
- **Steps**:
    1. Run `npm run test:coverage`.
    2. Import `LifeSport.postman_collection.json` into Postman.
    3. Run a "Collection Runner" test on core endpoints.
- **Pass Criteria**: Coverage ≥ 70% and all Postman tests pass.
- **Status**: [ ] PENDING
