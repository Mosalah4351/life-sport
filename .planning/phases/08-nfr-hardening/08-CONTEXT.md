# Phase 8 Context: NFR Hardening

## 1. Performance Verification
- **Method**: Use Chrome DevTools (Network/Performance tabs) and Lighthouse to verify response times.
- **Targets**:
    - QR Check-in Completion: ≤ 1.5s
    - Admin Dashboard Initial Load: ≤ 2.0s
    - Absence Alert Trigger: Within 2 hours of missed session (verified via clock manipulation/logs).

## 2. Scalability Testing
- **Strategy**: Create a `mega-seed.js` script to populate the database with:
    - 5,000+ Patient records.
    - 10,000+ Attendance records.
    - 100+ Active alerts.
- **Verification**: Manually assess dashboard scroll performance and query speed under "Mega Seed" conditions.

## 3. Test Coverage Strategy
- **Target**: ≥ 70% Service-Layer coverage.
- **Priorities**: 
    - **Logic Layer**: `AlertService`, `ClinicalSessionService` (Tier 2 focus).
    - **Core Layer**: `CheckinService`, `PatientService` (included to reach coverage target).
- **Tooling**: Jest with coverage reporting.

## 4. Documentation
- **Deliverable**: Generate a new `LifeSport.postman_collection.json` at the root of the server directory.
- **Content**: Include all authenticated endpoints for Admin, Physiotherapist, and Patient roles with example request bodies.

## 5. Reliability Testing
- **Method**: Manual verification of the "Offline Mode" check-in verification.
- **Steps**:
    1. Set browser network to "Offline" in DevTools.
    2. Perform multiple QR/Manual check-ins.
    3. Restore network and verify atomic balance decrement and DB sync.
