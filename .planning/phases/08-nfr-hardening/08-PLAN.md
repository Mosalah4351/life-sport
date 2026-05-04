# Phase 8 Plan: NFR Hardening

## Goal
Harden the Life Sport system to meet performance (≤1.5s/2s), scalability (5,000+ records), maintainability (70% coverage), and reliability targets.

## Tasks

### 1. Scalability & Seeding
- [ ] **Task 1.1**: Create `server/scripts/mega-seed.js` using `faker.js`.
    - Populate 5,000 Patients with realistic data.
    - Populate 10,000+ Attendance records distributed across the last 30 days.
    - Ensure unique phone numbers and valid object relationships.
- [ ] **Task 1.2**: Audit MongoDB indexes for `attendances`, `patients`, and `alerts` based on the ESR (Equality, Sort, Range) rule.

### 2. Performance Optimization & Audit
- [ ] **Task 2.1**: Perform a Baseline Audit using Chrome Lighthouse for the Admin Dashboard and Patient Portal.
- [ ] **Task 2.2**: Optimize Frontend performance:
    - Implement React `memo` or `useMemo` for dashboard KPI cards and activity feed items to prevent unnecessary re-renders during high-frequency socket updates.
- [ ] **Task 2.3**: Verify QR Check-in latency (≤1.5s) using custom console timing logs on the dev server.

### 3. Test Coverage Expansion (Target: 70%)
- [ ] **Task 3.1**: Refactor `server/src/services` to support Dependency Injection where missing.
- [ ] **Task 3.2**: Implement Unit Tests for `CheckinService` (Core).
- [ ] **Task 3.3**: Implement Unit Tests for `AlertService` and `ClinicalSessionService` (Logic).
- [ ] **Task 3.4**: Implement Unit Tests for `PatientService` and `PatientPortalController`.
- [ ] **Task 3.5**: Run `npm run test:coverage` and verify ≥ 70% coverage for the `src/services` folder.

### 4. Documentation & Reliability
- [ ] **Task 4.1**: Generate `server/LifeSport.postman_collection.json`.
    - Map all routes in `auth`, `patients`, `attendance`, `clinical`, `alerts`, and `dashboard`.
    - Include environment variables for `{{baseUrl}}` and `{{token}}`.
- [ ] **Task 4.2**: Manual Reliability Drill:
    - Perform "Offline" check-in sync test.
    - Verify Mongoose `$inc` atomicity for balance under "Mega Seed" load.

## Verification
- **V-1**: `npm run test:coverage` output shows `Statements: 70%+` for services.
- **V-2**: Lighthouse report shows performance score > 80 and LCP < 2.5s.
- **V-3**: Dashboard interaction remains smooth (no lag) with 5,000 patient records loaded.
- **V-4**: Postman collection successfully imports and executes 100% of core flows.
