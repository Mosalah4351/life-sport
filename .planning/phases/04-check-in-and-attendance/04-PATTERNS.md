# Phase 4: Check-in & Attendance - Patterns

## 1. Backend Patterns (MVC + Service Layer)

### 1.1 Service Pattern (The "Heavy Lifter")
- **File**: `server/src/services/CheckinService.js`
- **Analog**: `server/src/services/PatientService.js`
- **Pattern**:
  - Class-based singleton (`module.exports = new CheckinService()`).
  - Use Mongoose conditional updates for atomicity.
  - Integration with `AuditLog` for sensitive operations.
  - Timezone calculations using `@date-fns/tz`.

### 1.2 Controller Pattern (The "Thin Adapter")
- **File**: `server/src/controllers/CheckinController.js`
- **Analog**: `server/src/controllers/PatientController.js`
- **Pattern**:
  - Methods wrap service calls in `try...catch`.
  - Maps domain errors to HTTP status codes (e.g., "Patient not found" -> 404).
  - Validation of request body (existence of required fields).

### 1.3 Model Pattern
- **File**: `server/src/models/Attendance.js`
- **Analog**: `server/src/models/AuditLog.js`
- **Pattern**:
  - `timestamps: true`.
  - Explicit indexes for common query paths (`patientId`, `timestamp`, `dayKey`).
  - Enum-constrained fields (`method`).

### 1.4 Event Pattern
- **File**: `server/src/events/eventBus.js`
- **Pattern**:
  - Simple `EventEmitter` singleton.
  - Decouples Check-in from side-effects (Socket.IO, Alerts).

## 2. Frontend Patterns (RTK + Component Atoms)

### 2.1 Service & Slice Pattern
- **Files**: `client/src/services/checkinService.js`, `client/src/store/slices/checkinSlice.js`
- **Analog**: `client/src/store/slices/patientSlice.js`
- **Pattern**:
  - `createAsyncThunk` for API calls.
  - Centralized state for scanning results, loading indicators, and offline queue status.

### 2.2 Offline Queue Pattern
- **File**: `client/src/services/offlineQueue.js`
- **Pattern**:
  - `Dexie` wrapper for IndexedDB operations.
  - Foreground sync logic on app initialization.

### 2.3 Component Pattern
- **Atomic Reuse**:
  - `Modal` atom for Overrides.
  - `Badge` atom for balance alerts and queued status.
  - `Input` atom for manual search.
- **Scanner Integration**:
  - `html5-qrcode` encapsulated in a `Scanner` component.
  - Clean lifecycle management (stop/clear scanner on unmount).
