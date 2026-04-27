# Pitfalls Research

**Domain:** Physical Therapy Clinic Management System (MERN stack — Egypt)
**Researched:** 2026-04-27
**Confidence:** HIGH

## Critical Pitfalls

### Pitfall 1: Render Free Tier Spin-Down Kills Socket.IO and node-cron

**What goes wrong:**
Render's free tier spins down web services after **15 minutes of no inbound traffic** (HTTP or WebSocket messages). When spun down, Socket.IO persistent connections are destroyed, all connected clients lose real-time alert push, and node-cron scheduled jobs silently stop running. The absence detector cron (FR-07) — which must run daily — will simply not execute. The service takes ~1 minute to spin back up on the next request, during which all check-ins, alerts, and cron jobs are dead.

**Why it happens:**
Developers test locally where the server runs 24/7, then deploy to Render free tier assuming it's equivalent. Render's docs explicitly state: "Free web services spin down after 15 minutes without inbound traffic. This includes both HTTP requests and WebSocket messages from existing connections." The WebSocket connections themselves count as inbound traffic while alive, but if all users close their browsers (e.g., after clinic hours 8PM-8AM), the service spins down and the 9AM cron never fires the next morning.

**How to avoid:**
1. **Implement a keep-alive ping** — Use a free external uptime monitor (UptimeRobot, Cronitor) to HTTP-ping the Render service every 14 minutes, preventing spin-down during clinic hours.
2. **Decouple cron from the web server** — Use MongoDB as the source of truth for "last checked" timestamps. On server startup (or first request after spin-up), run a startup check: "Has the absence detector run today? If not, run it now." This makes the system resilient to spin-down.
3. **Document the spin-down gap** — In the startup handler, log when the server was down and for how long, so the admin can verify no absences were missed.
4. **Budget for Render Starter ($7/mo)** — If trial credits run out or reliability matters, the paid tier doesn't spin down. Flag this as a known cost.

**Warning signs:**
- Socket.IO clients getting `transport close` errors in console
- `node-cron` jobs not firing (check server logs for gaps)
- First request of the day taking ~60 seconds (cold start after spin-down)
- Patients not receiving absence SMS alerts

**Phase to address:** Phase 1 (infrastructure/auth) — must be solved before any real-time or cron features work reliably

---

### Pitfall 2: Offline QR Check-In Queue Loses Data on Browser Tab Close or Refresh

**What goes wrong:**
The offline queue (`offlineQueue.js`) stores check-ins in memory (JavaScript array/variable) while the connection is down. If the user refreshes the page, closes the browser tab, or the browser kills the tab for memory, all queued check-ins are permanently lost. The patient was told "checked in" but the server never received the record — session balance was never decremented, attendance was never recorded. This directly violates the core value proposition: "every check-in decrements the session balance accurately."

**Why it happens:**
In-memory queues are the simplest implementation and work during brief disconnections (seconds). But Egyptian clinic internet can be flaky for minutes. Staff may refresh "to fix it." React app hot-reloads during development. The queue vanishes on any page lifecycle event.

**How to avoid:**
1. **Use IndexedDB (via `idb` library) or localStorage** — Persist queued check-ins to browser storage. IndexedDB is preferred: supports structured data, larger storage, async API. `idb` is a tiny wrapper (~1.5KB) that makes IndexedDB pleasant.
2. **Queue lifecycle:** On check-in attempt → detect offline → write to IndexedDB → show "queued" UI → on `online` event or Socket reconnect → read from IndexedDB → POST to server → on 200, clear from IndexedDB → update UI.
3. **Add a queue status indicator** in the UI: "2 check-ins pending sync" so staff knows data hasn't reached the server.
4. **Handle duplicate prevention** — Each queued check-in gets a client-generated UUID. The server's `AttendanceService.checkIn()` must be idempotent: if an attendance record with that UUID already exists, return success without double-decrementing balance.
5. **Test the offline-then-refresh scenario explicitly** — This is the edge case that will bite in production.

**Warning signs:**
- Queue stored in a React state variable or module-level `const queue = []`
- No persistence layer for the queue
- No queue status shown in the UI
- No idempotency key on check-in records

**Phase to address:** Phase 2 (check-in core) — offline queue is part of FR-02 and must be persistent from day one

---

### Pitfall 3: Session Balance Race Condition on Concurrent Check-Ins

**What goes wrong:**
Two patients check in simultaneously (QR + manual, or two QRs at once). Both requests read `patient.sessionsRemaining = 2`, both pass the limit validation (≥1), both decrement to 1, both write back 1. Result: patient had 2 sessions, got 2 check-ins, but balance shows 1 instead of 0. Or worse: patient had 1 session, both pass validation with stale reads, both decrement, balance goes to -1 or 0 depending on last-write-wins — a negative balance is a billing error.

**Why it happens:**
MongoDB does NOT have atomic find-and-modify by default on document fields. The typical Mongoose pattern is: `const patient = await Patient.findById(id); patient.sessionsRemaining--; await patient.save();` — this is a read-modify-write cycle with no locking. Under concurrent requests, both reads happen before either write.

**How to avoid:**
1. **Use `findOneAndUpdate` with atomic operators** — `Patient.findOneAndUpdate({ _id: id, sessionsRemaining: { $gt: 0 } }, { $inc: { sessionsRemaining: -1 } }, { new: true })`. This is a single atomic operation: the query checks the condition, the update decrements, all in one DB round-trip. If `sessionsRemaining` is 0, the query returns `null` — check-in denied.
2. **Handle the "denied" case** — When `findOneAndUpdate` returns null, it means balance was 0 (or patient not found). Return a clear error: "No sessions remaining."
3. **Wrap check-in + attendance creation in a MongoDB transaction** — Since Mongoose 8.x supports transactions with `Connection#transaction()`, use it: atomically decrement balance AND create attendance record, or roll back both. This prevents the case where balance decrements but attendance creation fails.
4. **Never do read-then-write on balance** — Ban the pattern `patient.sessionsRemaining--; patient.save()` in code review.

**Warning signs:**
- `Patient.findById()` followed by `patient.save()` for balance operations
- No `$inc` or `$set` atomic operators in balance updates
- No MongoDB transactions spanning balance + attendance
- Intermittent "balance off by 1" reports from clinic staff

**Phase to address:** Phase 2 (check-in core) — balance accuracy is the #1 business value; must be atomic from the first implementation

---

### Pitfall 4: RTL Arabic Layout Breaks in Half-Baked i18n Implementation

**What goes wrong:**
Arabic text renders LTR (left-to-right), numbers appear reversed (phone "01012345678" displays as "87654321010" in some inputs), CSS flexbox/grid layouts are mirrored incorrectly, modals and dropdowns position off-screen on RTL, and some pages render RTL while nested components stay LTR — creating a "mosaic" of broken alignment. The `dir="rtl"` is set on `<html>` but not propagated to dynamically rendered content, or it toggles inconsistently when switching languages.

**Why it happens:**
Developers build the UI in English first, then "add Arabic later" as a translation layer. But RTL is not just translation — it's a fundamentally different layout direction. CSS properties like `margin-left`, `padding-right`, `text-align: left`, `float: left` are hardcoded everywhere. The `dir` attribute is toggled but Tailwind utility classes still use `ml-4`, `pr-2`, etc. which are direction-agnostic in Tailwind v3 only if you use `ms-4`/`pe-2` (logical properties) — but most devs don't.

**How to avoid:**
1. **Build Arabic RTL first, not second** — Since Arabic is the default language for this Egyptian clinic, develop with `dir="rtl"` from day one. English LTR is the "translation" to add later.
2. **Use Tailwind's logical properties** — Replace `ml-4` → `ms-4` (margin-inline-start), `pr-2` → `pe-2` (padding-inline-end), `text-left` → `text-start`, `right-0` → `end-0`. Tailwind v3 supports these via the `logical` plugin or built-in since v3.3. Verify Tailwind config includes `logicalProperties: true` or use the built-in `start`/`end` utilities.
3. **Set `dir` on `<html>` dynamically** — Use `useEffect` on language change: `document.documentElement.dir = i18n.language === 'ar' ? 'rtl' : 'ltr'`; `document.documentElement.lang = i18n.language;`
4. **Never hardcode directional CSS** — Ban `left:`, `right:`, `margin-left`, `padding-right` in code review. Use `start`/`end` or `inline-start`/`inline-end`.
5. **Test every component in both directions** — Add a language toggle to your dev toolbar and flip constantly. If a component breaks in RTL, it's a bug, not a feature.
6. **Arabic numeral rendering** — Use `dir="ltr"` on phone number inputs/outputs to prevent digit reordering. Egyptian phone numbers (010x/011x/012x/015x) must display LTR even in RTL context.

**Warning signs:**
- UI built in English first, Arabic "added" at the end
- Hardcoded `left`/`right` CSS or Tailwind `ml-`/`mr-`/`pl-`/`pr-` utilities
- `dir` attribute only on `<html>`, not verified on dynamic content
- Phone numbers rendering incorrectly in Arabic mode
- No language toggle in dev mode for testing

**Phase to address:** Phase 1 (UI foundation) — RTL must be in the design system from the first atom component; retrofitting is 3-5x more expensive

---

### Pitfall 5: Socket.IO Event Handler Duplication on Reconnect

**What goes wrong:**
Every time Socket.IO reconnects (which happens frequently — network drops, tab sleep, Render spin-down/restart), the `connect` event fires. If event listeners (e.g., `socket.on('alert:new', ...)`) are registered inside the `connect` handler, they accumulate: after 5 reconnects, every alert fires 5 times. The physio dashboard shows duplicate popups, the admin sees repeated notifications, and the UI becomes unusable.

**Why it happens:**
Socket.IO's official troubleshooting docs call this out explicitly: "The `connect` event will be emitted every time the socket reconnects, so the event listeners must be registered OUTSIDE the `connect` event listener." This is the #1 Socket.IO gotcha. Developers naturally put everything inside the connect handler to "ensure it's set up after connection."

**How to avoid:**
1. **Register data event listeners OUTSIDE the `connect` handler:**
   ```javascript
   // BAD — accumulates on each reconnect
   socket.on("connect", () => {
     socket.on("alert:new", (data) => { /* fires N times after N reconnects */ });
   });
   
   // GOOD — registered once, survives reconnects
   socket.on("alert:new", (data) => { /* always fires once */ });
   socket.on("connect", () => { /* re-sync state, re-join rooms */ });
   ```
2. **Use the `connect` handler only for:** re-authentication, rejoining rooms, requesting missed state (sync since last connection).
3. **Use Socket.IO's `connectionStateRecovery` (v4.6+)** — Enable on server: `connectionStateRecovery: { maxDisconnectionDuration: 2 * 60 * 1000 }`. This automatically replays missed packets after short disconnections. Check `socket.recovered` on reconnect to decide if you need a full state sync.
4. **Write a custom hook** `useSocketEvent(event, handler)` that registers once and cleans up on unmount.

**Warning signs:**
- `socket.on()` calls inside `socket.on("connect", ...)` blocks
- Duplicate alerts/notifications after network interruption
- Alert count increases after each reconnect
- No `connectionStateRecovery` config on the server

**Phase to address:** Phase 3 (real-time alerts) — Socket.IO architecture must be correct from the first implementation

---

### Pitfall 6: node-cron Timezone Drift — Africa/Cairo vs UTC

**What goes wrong:**
The absence detector cron runs daily, but the developer either doesn't set a timezone (defaults to server local time, which on Render Frankfurt is CET/CEST), or sets it incorrectly. The job runs at the wrong time: e.g., 2AM Cairo time instead of 9AM, or shifts by an hour when daylight saving time changes (Egypt observes DST inconsistently). The cron misses the daily window, or runs twice across DST boundaries, generating duplicate absence alerts.

**Why it happens:**
node-cron's `cron.schedule()` accepts a timezone option, but it's not in the standard cron expression syntax — it's a third parameter: `cron.schedule('0 9 * * *', task, { timezone: 'Africa/Cairo' })`. Developers often forget this parameter, or use UTC and do manual offset math (`0 7 * * *` for UTC+2), which breaks when DST changes. Egypt's DST policy has changed multiple times (2023: no DST; 2024: DST reinstated from last Friday of April to last Thursday of October). Hardcoded offsets will rot.

**How to avoid:**
1. **Always use the `timezone` option** — `cron.schedule('0 9 * * *', runAbsenceDetector, { timezone: 'Africa/Cairo' })`. This uses the IANA timezone database and handles DST automatically.
2. **Never hardcode UTC offsets** — `0 7 * * *` (UTC) assumes Cairo is always UTC+2, which is wrong during DST (UTC+3).
3. **Verify the timezone string** — `Africa/Cairo` is the correct IANA identifier. Not `Egypt/Cairo`, not `EET`, not `UTC+2`.
4. **Add a startup timezone check** — On server boot, log: `Server timezone: ${Intl.DateTimeFormat().resolvedOptions().timeZone}, Cron timezone: Africa/Cairo, Current Cairo time: ${new Date().toLocaleString('en-US', { timeZone: 'Africa/Cairo' })}`.
5. **Make the cron time configurable** — Store in environment variables: `CRON_ABSENCE_HOUR=9`, `CRON_TIMEZONE=Africa/Cairo`. This allows adjustment without redeployment.

**Warning signs:**
- Cron expression without `timezone` option
- Hardcoded UTC offsets in cron expressions
- No startup log verifying Cairo time
- Absence alerts arriving at wrong times or duplicated

**Phase to address:** Phase 3 (absence detection + cron) — timezone config must be in the initial cron implementation

---

### Pitfall 7: Twilio Trial Account Can Only Send to Verified Numbers

**What goes wrong:**
The developer integrates Twilio SMS, tests with their own phone number (verified), and it works. In the demo, the professor's phone is verified — works. But when the system tries to SMS an actual patient at a random Egyptian phone number, it fails silently: Twilio trial accounts can only send to verified numbers. The SMS status returns `undelivered` or the message is queued but never sent. The absence alert system appears to work in testing but completely fails in any real scenario.

**Why it happens:**
Twilio's trial docs are explicit: "You can call or message only verified recipients from a trial account." Each number must be manually verified in the Twilio Console. For a clinic with 200 patients, manually verifying every phone number is impossible. Developers don't realize this restriction until they try to send to an unverified number.

**How to avoid:**
1. **Document this as a known limitation from day one** — Mark in README: "SMS only works with verified numbers in Twilio trial mode. Upgrade to paid account ($1/mo minimum + per-SMS cost) for production."
2. **Design SMS as a pluggable service** — Abstract SMS behind an `SmsService` interface with `send(to, body)`. Implement `TwilioSmsService` for production and `LogSmsService` (logs to console/file) for development and demo. The `LogSmsService` demonstrates the feature without Twilio dependency.
3. **Handle Twilio errors gracefully** — Check `message.status` after sending: if `failed` or `undelivered`, log the `errorCode` and `errorMessage`, and show a UI warning to admin: "SMS to patient X failed — Twilio account may need upgrade."
4. **Budget for Twilio upgrade** — Twilio SMS to Egypt costs ~$0.07-0.10 per message. For 200 patients, worst case ~$20/month. Include this in the project's cost documentation.
5. **Consider Egyptian SMS alternatives** — If Twilio becomes too expensive, the `SmsService` abstraction allows swapping to a local Egyptian SMS provider (e.g., Connekta, Beem) later.

**Warning signs:**
- Twilio integration tested only with developer's own number
- No fallback or logging when SMS fails
- No `SmsService` abstraction — Twilio calls scattered in business logic
- No UI indication that SMS failed to send

**Phase to address:** Phase 3 (absence detection + SMS) — design the abstraction from the start; don't hardcode Twilio everywhere

---

### Pitfall 8: EventBus Singleton Not Clearing Listeners Between Tests

**What goes wrong:**
The EventBus (Observer pattern → Socket.IO) is implemented as a Singleton. In tests, events registered in one test file leak into the next. Test A registers a listener, test B triggers an event, and test B fails because test A's listener also fires (or modifies state). Tests become order-dependent and flaky. With 70% service test coverage required (NFR-06.2), flaky tests make the coverage target unachievable.

**Why it happens:**
Singletons persist across test files in Jest (same process). The `EventBus.on('check-in', handler)` from test A is never cleaned up because there's no `afterEach` that calls `EventBus.removeAllListeners()`. This is the classic Singleton-in-tests problem.

**How to avoid:**
1. **Add a `reset()` method to EventBus** — `EventBus.reset()` or `EventBus.removeAllListeners()` that clears all registered listeners. Call it in `afterEach()` or `beforeEach()` in test setup.
2. **Use Jest's `jest.isolateModules()`** for service tests that import EventBus — this creates a fresh module registry per test.
3. **Consider dependency injection instead of Singleton** — Pass the EventBus instance to services via constructor: `new AttendanceService({ eventBus, patientModel })`. This makes tests trivially mockable.
4. **Global test setup** — Create a `tests/setup.js` that calls `EventBus.reset()` before each test.

**Warning signs:**
- EventBus imported as Singleton across test files
- Tests pass in isolation but fail when run together
- Test order affecting results
- No `reset()` or `removeAllListeners()` in EventBus class

**Phase to address:** Phase 1 (architecture foundation) — EventBus is infrastructure; its testability must be designed in from the start

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| In-memory offline queue instead of IndexedDB | Ship check-in feature faster | Data loss on refresh/close — violates core value | Never — balance accuracy is the product |
| Read-then-write balance update (`findById` → `save`) | Simpler code, no atomic operator learning | Race conditions under concurrency → balance errors | Never — use `findOneAndUpdate` + `$inc` |
| Build English first, add Arabic "later" | Faster initial development | 3-5x cost to retrofit RTL — every component rewritten | Never — Arabic is the primary language |
| Hardcode Twilio calls in business logic | Faster SMS integration | Cannot swap providers; hard to test; no failure handling | Only in Phase 3 if under extreme time pressure, then refactor immediately |
| Skip MongoDB transactions for check-in | Simpler service code | Balance + attendance can become inconsistent | Never for check-in; acceptable for non-critical writes (e.g., treatment program edits) |
| `ml-`/`mr-` Tailwind utilities instead of logical `ms-`/`me-` | Muscle memory, most tutorials use them | RTL layout breaks; every component needs audit | Never — use logical properties from day one |
| Store JWT in localStorage instead of httpOnly cookie | Simpler client-side auth flow | XSS token theft; no CSRF protection | Acceptable for course project MVP if XSS is mitigated (Helmet, sanitize), but flag for upgrade |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Socket.IO + Vercel/Render | Assuming Socket.IO works on any Node hosting | Backend MUST be on Render (persistent process), NOT Vercel (serverless) — Vercel kills connections between requests |
| Socket.IO CORS | Using `origin: "*"` with `credentials: true` | This fails per spec — use explicit origin list or `origin: (req, callback) => callback(null, true)` |
| node-cron on Render | Assuming cron runs 24/7 on free tier | Free tier spins down after 15min idle — implement keep-alive or startup-check pattern |
| Twilio trial | Sending to unverified phone numbers | Only verified numbers work in trial — abstract SMS service, log failures, document upgrade path |
| Twilio SMS to Egypt | Using E.164 without country code `+20` | Egyptian numbers must be `+201012345678` not `01012345678` — add `+20` prefix transformation |
| html5-qrcode library | Assuming QR scanner works in all browsers | Requires HTTPS and camera permissions — test on actual clinic devices; Safari on iOS has specific constraints |
| MongoDB Atlas free tier | Assuming no connection limits | M0 free tier: 500 connections max — sufficient for clinic scale but monitor; cold starts after idle can add 2-5s latency |
| React + RTL | Setting `dir` only on initial render | Must update `document.documentElement.dir` on every language change via `useEffect` + i18n language change event |

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Dashboard aggregates on every page load | Dashboard takes >2s (violates NFR-01) as attendance records grow | Pre-aggregate daily stats: store `dailySummary` document updated on each check-in; dashboard reads summary, not raw records | ~1000+ attendance records (within first month of 200-patient clinic) |
| Socket.IO broadcast to all connected clients | Unnecessary network traffic; browser memory grows | Use rooms: only emit alerts to relevant role dashboards (`io.to('admin-room').emit(...)`, `io.to('physio-room').emit(...)`) | ~50+ concurrent connections (unlikely at clinic scale but wasteful) |
| N+1 queries in patient list with company lookup | Patient list slow as patients grow | Use Mongoose `.populate('companyId')` or embed company name in patient document | ~100+ patients with separate company queries per row |
| No pagination on attendance history | Patient portal loads all records at once | Implement cursor-based or offset pagination (20 records per page) | ~500+ attendance records per patient (after ~1 year) |
| QR code generation synchronous on registration | Registration takes >3s if QR generation is CPU-bound | Generate QR client-side using `qrcode` library (runs in browser) or generate on-demand from patient ID (no storage needed — QR content IS the patient ID) | Noticeable at any scale if done server-side |

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Phone number as sole identifier without rate limiting on login | Brute-force attacks on phone + password; SMS pumping fraud on Twilio | Implement `express-rate-limit` (already in stack) — 5 attempts per 15 min per IP; lockout after 5 failed attempts (FR-11) |
| QR code contains only patient ID with no signature/timestamp | Anyone can forge a QR code by knowing a patient ID → unauthorized check-in | Include an HMAC signature in QR payload: `HMAC(patientId + timestamp, secret)`. Validate on scan. Or: QR contains patientId + short-lived token |
| JWT stored in localStorage | XSS attack steals token → session hijack | Use httpOnly secure cookies if possible; otherwise, short 8h expiry (already specified in FR-11) limits damage window |
| No server-side RBAC validation | Client hides UI but API endpoints unprotected — physio can call admin endpoints | Every route checks `req.user.role` via middleware — never trust client-side role checks alone |
| MongoDB injection via unsanitized phone input | Malicious phone number input could contain NoSQL operators | `express-mongo-sanitize` is in the stack — ensure it's in middleware chain BEFORE routes; validate Egyptian phone regex (`^01[0-2,5]\d{8}$`) server-side |
| Twilio credentials in source code | Account takeover, SMS fraud, billing attack | Use `dotenv` (already in stack) — NEVER commit `.env`; add `.env` to `.gitignore` from project init |

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| No feedback when QR scan fails silently | Patient stands at scanner, nothing happens, staff doesn't know | Show clear error states: "Camera not available", "QR not recognized", "Network offline — check-in queued" |
| Clinical alerts only shown once at check-in | Physio misses critical Warning/Critical note if they navigate away | Persistent alert banner on patient card (not just popup); unacknowledged Critical notes prevent session start |
| Balance only shows remaining number | "3 sessions left" is ambiguous — 3 per what period? | Show: "3 sessions remaining (limit: 2/day, 6/week). Last visit: Apr 25." Context prevents confusion. |
| No confirmation before admin balance top-up | Admin accidentally types 1000 instead of 10 → patient has 1000 sessions | Confirm modal: "Add 10 sessions to Ahmed Hassan? Current balance: 3. New balance: 13." |
| Arabic/English toggle hidden in settings | Arabic-first users can't find language switch; English-speaking physio can't switch either | Language toggle visible in header/navbar on every page — not buried in settings |
| Absence alert SMS with no context | Patient gets "You missed a session" SMS with no actionable info | Include: clinic name, missed date, remaining sessions, and phone number to call: "Life Sport: You missed your Apr 25 session. 3 sessions remaining. Call 010xxxxxxx to reschedule." |

## "Looks Done But Isn't" Checklist

- [ ] **Offline check-in:** Often missing persistence (IndexedDB) — verify queue survives browser refresh
- [ ] **Session balance:** Often missing atomicity — verify `findOneAndUpdate` with `$inc`, not `findById` + `save`
- [ ] **RTL Arabic:** Often missing logical CSS properties — verify no `left`/`right`/`ml-`/`mr-` in any component
- [ ] **Socket.IO alerts:** Often missing reconnect handling — verify listeners registered outside `connect` handler
- [ ] **Absence cron:** Often missing timezone config — verify `{ timezone: 'Africa/Cairo' }` in `cron.schedule()`
- [ ] **Twilio SMS:** Often missing trial account limitation awareness — verify SMS works to unverified numbers OR document limitation
- [ ] **Authentication lockout:** Often missing server-side enforcement — verify lockout is checked in middleware, not just client-side
- [ ] **CORS for Socket.IO:** Often misconfigured — verify explicit origin list, not `origin: "*"` with `credentials: true`
- [ ] **Doctor visit notes:** Often missing mandatory acknowledgment flow — verify session cannot proceed without acknowledgment
- [ ] **Company billing:** Often missing flexible contract support — verify multiple contracts per company with custom pricing
- [ ] **Patient portal:** Often not truly read-only — verify no write endpoints accessible to patient role
- [ ] **E2E bilingual:** Often only i18n keys translated — verify all hardcoded strings (validation messages, error codes, toast notifications) use `t()` function

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| In-memory queue lost data | MEDIUM | Reconstruct from server logs (if check-in hit API but balance wasn't decremented); manual balance adjustment by admin |
| Balance race condition (negative balance) | LOW | Admin manually adjusts balance; add `$gt: 0` guard to prevent future occurrences |
| RTL not built-in from start | HIGH | Audit every component for directional CSS; replace all `ml-`/`mr-` with `ms-`/`me-`; test every page in both directions |
| Socket.IO duplicate handlers | LOW | Refactor to register outside `connect`; clear duplicate listeners; add `connectionStateRecovery` |
| Cron timezone wrong | LOW | Add `timezone` option; verify with startup log; rerun missed absence check manually |
| Twilio trial limitation discovered late | MEDIUM | Implement `SmsService` abstraction; use `LogSmsService` for demo; document upgrade path |
| EventBus test contamination | LOW | Add `reset()` method; add global test setup; re-run test suite |
| Render spin-down during clinic hours | MEDIUM | Add keep-alive ping; implement startup-check for missed cron runs; consider paid tier |

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Render spin-down kills Socket.IO + cron | Phase 1 (infrastructure) | Keep-alive ping running; server stays up during idle; startup check compensates for downtime |
| Offline queue data loss | Phase 2 (check-in core) | Queue survives browser refresh; queue status shown in UI; idempotency prevents duplicates |
| Session balance race condition | Phase 2 (check-in core) | `findOneAndUpdate` with `$inc` used; concurrent check-in test passes (2 simultaneous requests, balance correct) |
| RTL Arabic layout breaks | Phase 1 (UI foundation) | Every atom/molecule uses logical CSS properties; Arabic renders correctly on all pages; language toggle works instantly |
| Socket.IO event handler duplication | Phase 3 (real-time alerts) | No listeners inside `connect` handler; `connectionStateRecovery` enabled; reconnect test shows single alert |
| node-cron timezone drift | Phase 3 (absence detection) | `{ timezone: 'Africa/Cairo' }` in cron config; startup log shows correct Cairo time; DST transition tested |
| Twilio trial account restriction | Phase 3 (absence detection) | `SmsService` abstraction implemented; `LogSmsService` works for demo; Twilio failure shows UI warning |
| EventBus test contamination | Phase 1 (architecture) | `EventBus.reset()` in test setup; tests pass in any order; no cross-test state leakage |

## Sources

- Socket.IO official docs: Client offline behavior (https://socket.io/docs/v4/client-offline-behavior/) — buffered events, volatile events, `socket.connected` attribute
- Socket.IO official docs: Connection state recovery (https://socket.io/docs/v4/connection-state-recovery/) — `connectionStateRecovery` option, `maxDisconnectionDuration`, `socket.recovered` attribute
- Socket.IO official docs: Troubleshooting connection issues (https://socket.io/docs/v4/troubleshooting-connection-issues/) — duplicate event registration, `socket.id` ephemeral nature, serverless deployment warning
- Socket.IO official docs: Server options (https://socket.io/docs/v4/server-options/) — CORS configuration, `origin` vs `origins`, `credentials: true` restriction
- Mongoose official docs: Transactions (https://mongoosejs.com/docs/transactions.html) — `Connection#transaction()`, `transactionAsyncLocalStorage`, parallel operations unsupported
- Render official docs: Free instance limitations (https://render.com/docs/free) — 15-minute idle spin-down, ephemeral filesystem, 750 free hours/month
- Twilio official docs: Trial account limitations (https://www.twilio.com/docs/usage/tutorials/how-to-use-your-free-trial-account) — verified numbers only, one phone number per trial, E.164 format required
- react-i18next official docs: Testing (https://react.i18next.com/misc/testing) — mocking `useTranslation`, `withTranslation` HOC testing patterns
- Personal domain knowledge: RTL/bidirectional layout in web applications, Egyptian healthcare context, clinic management workflows

---
*Pitfalls research for: Life Sport 2 — Physical Therapy Clinic Management System*
*Researched: 2026-04-27*
