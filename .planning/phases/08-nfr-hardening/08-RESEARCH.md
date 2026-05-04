# Phase 8 Research: NFR Hardening

## Standard Stack

### 1. Performance Measurement
- **Chrome DevTools**: Primary tool for measuring page load and interaction latency.
- **Lighthouse**: Integrated tool for auditing Core Web Vitals (LCP, CLS, INP) and SEO/Accessibility scores.
- **Performance Observer API**: Can be used in frontend code to track specific user interaction timings (e.g., QR scan result to balance update).

### 2. Scalability & Seeding
- **Faker.js**: Recommended for generating realistic dummy data (names, phone numbers, addresses).
- **Mongoose `insertMany()`**: Essential for bulk seeding 5,000+ records to avoid individual save overhead and index rebuild thrashing.
- **MongoDB ESR Rule**: Compound indexing strategy (Equality, Sort, Range) to ensure O(log n) lookups for the 5,000 record set.

### 3. Test Coverage
- **Jest**: The project's existing test runner.
- **Instanbul (c8)**: Integrated into Jest for coverage reporting.
- **Supertest**: For integration-level service testing if unit tests require too much mocking of the database.

### 4. Documentation
- **Postman Collection v2.1**: The industry standard for shared API documentation.

## Architecture Patterns

### 1. ESR (Equality, Sort, Range) Indexing
For the `attendances` collection, which will grow the fastest:
- Index: `{ patientId: 1, dayKey: 1, createdAt: -1 }`
- Equality: `patientId`
- Sort: `createdAt` (for history views)
- Range: `dayKey` (for daily stats)

### 2. Service Layer Mocking Pattern
To achieve 70% coverage without a live database:
- Inject models into services via constructor (Dependency Injection).
- Use `jest.mock()` to replace Mongoose models with plain objects that return promises.

## Don't Hand-Roll

- **Load Test Engine**: Use k6 or Artillery if the "Mega Seed" approach reveals performance bottlenecks. Do not build custom loop-based load scripts.
- **Documentation UI**: Use Postman or Swagger; do not build a custom "API Docs" page in React.
- **Coverage Reporter**: Use Jest's built-in coverage tool; do not manually calculate SLOC vs covered lines.

## Common Pitfalls

- **N+1 Queries in Seeding**: Ensure the `mega-seed.js` script doesn't fetch the patient for every attendance record in a loop.
- **Async Leak in Tests**: Ensure all database connections and socket listeners are closed after tests to avoid `jest --detectOpenHandles` failures.
- **RTL/LTR Layout Shifts**: Performance audits should check if layout shifting (CLS) occurs during language toggle.
- **Render Cold Starts**: Be aware that Render free tier spins down after 15 mins of inactivity; performance targets (2s) apply to "warm" instances.

## Code Examples

### Efficient Seeding with `insertMany`
```javascript
const patients = [];
for (let i = 0; i < 5000; i++) {
  patients.push({
    name: faker.person.fullName(),
    phone: `010${Math.floor(10000000 + Math.random() * 90000000)}`,
    // ...
  });
}
await Patient.insertMany(patients, { ordered: false });
```

### Measuring QR Performance
```javascript
const start = performance.now();
const result = await checkinService.checkIn(qrData);
const end = performance.now();
console.log(`QR Processed in ${end - start}ms`);
```
