# Phase 4: Check-in & Attendance - Research

## 1. Technical Domain: QR Scanning & Hardware
- **Library**: `html5-qrcode@2.3.8` (as per STACK.md).
- **Safari iOS Compatibility**: 
  - Issue: Camera permissions and `getUserMedia` constraints on iOS 17+.
  - Fix: Use `aspectRatio: 1.0` and handle `NOT_ALLOWED_ERROR` gracefully. Always request permissions explicitly on component mount.
  - Performance: Limit to `Html5QrcodeSupportedFormats.QR_CODE` to reduce overhead.
- **Alternative**: If `html5-qrcode` fails Safari UAT, the fallback is `@zxing/browser`, but we will stick to the project-specified library first.

## 2. Technical Domain: Offline Persistence
- **Library**: `dexie@4` (Promise-based IndexedDB wrapper).
- **Schema**:
  ```javascript
  import Dexie from 'dexie';
  const db = new Dexie('LifeSportOffline');
  db.version(1).stores({
    pendingCheckins: '++id, patientId, scannedAt, syncStatus'
  });
  ```
- **Sync Logic**: 
  - Trigger on `window.addEventListener('online')` and `CheckinPage` mount.
  - Process sequentially using `for...of` with `await` to maintain chronological order for balance accuracy.
  - Failed syncs remain in `pendingCheckins` with `syncStatus: 'failed'` for manual resolution.

## 3. Technical Domain: Backend Atomicity & Timezones
- **Atomic Decrement**:
  - Filter: `{ _id: patientId, sessionBalance: { $gt: 0 } }`
  - Update: `{ $inc: { sessionBalance: -1 } }`
  - Returns `null` if balance is already 0, preventing race-condition double-decrements.
- **Timezone Boundary**:
  - Library: `@date-fns/tz` (TZDate).
  - Logic: `new TZDate(new Date(), 'Africa/Cairo')` -> `format(..., 'yyyy-MM-dd')`.
  - This ensures `dayKey` switches at Cairo midnight regardless of server location (Render Frankfurt).

## 4. Technical Domain: EventBus Pattern
- **Implementation**: Node `EventEmitter` singleton.
- **Pattern**: 
  - `server/src/events/eventBus.js` exports a single instance.
  - `CheckinService` emits `'checkin.completed'`.
  - Subscribers (in later phases) register via `eventBus.on()`.
  - **Critical**: Must register error listener to prevent process crashes on unhandled errors.

## 5. UI/UX Patterns
- **Confirmation Card**: 3-second auto-reset using `setTimeout`.
- **Manual Search**: 300ms debounce on input to `GET /api/patients?search=`.
- **Override Modal**: Mandatory `overrideReason` text field before re-submitting with `override: true`.

## 6. Security (NFR-SEC-03/04)
- **HTTPS**: Render (Frankfurt) handles SSL termination at the load balancer; `helmet` ensures HSTS.
- **Encryption at Rest**: MongoDB Atlas M0 (Free Tier) encrypts all data at rest by default. No extra implementation needed.

## 7. Validation Architecture (Nyquist Dimension 8)
- **Unit Tests**: `CheckinService` logic (block/warn rules, atomic decrement, Cairo dayKey).
- **Integration Tests**: `POST /api/checkins` endpoints with various balance/limit states.
- **Frontend Tests**: Scanner permission handling, IndexedDB queueing, and sync resolution UX.
