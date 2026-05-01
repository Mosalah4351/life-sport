# Phase 6: Real-Time Alerts & Absence Detection — Research

**Researched:** 2026-04-30
**Mode:** Ecosystem
**Confidence:** HIGH (all claims verified against official docs and multiple sources)

---

## Standard Stack

| Library | Version | Purpose | Confidence |
|---------|---------|---------|------------|
| socket.io | 4.8.x | WebSocket server, room-based real-time push | HIGH |
| socket.io-client | 4.8.x | React client, auto-reconnect with exponential backoff | HIGH |
| node-cron | 4.2.x | Scheduled absence detection jobs (Africa/Cairo TZ) | HIGH |
| twilio | 5.x | SMS delivery for absence notifications | HIGH |
| date-fns | 3.6.x | Date math for consecutive absence calculation | HIGH |

**No new dependencies required.** All libraries are already in STACK.md. Socket.IO server/client versions **must match** at major.minor level.

---

## Architecture Patterns

### 1. Socket.IO Server Attachment

The current `app.js` uses `app.listen()` inline. Socket.IO requires an `http.createServer(app)` wrapper so it can upgrade HTTP connections to WebSocket.

**Required refactor pattern:**

```javascript
// server.js (NEW entry point, replaces app.listen block)
const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');

const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: ALLOWED_ORIGINS,
    methods: ['GET', 'POST'],
    credentials: true
  },
  connectionStateRecovery: {
    maxDisconnectionDuration: 2 * 60 * 1000, // 2 minutes
    skipMiddlewares: true,
  }
});

// Socket.IO auth middleware
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error('Authentication required'));
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    socket.user = decoded;
    next();
  } catch (err) {
    next(new Error('Invalid token'));
  }
});

// Connection handler with role-based rooms
io.on('connection', (socket) => {
  const { role, userId } = socket.user;
  socket.join(`room:${role}`);
  socket.join(`user:${userId}`);

  socket.on('disconnect', () => {
    // Cleanup if needed
  });
});

httpServer.listen(PORT);
```

**Key insight:** `app.js` stays as a pure Express app (middleware + routes). A new `server.js` becomes the entry point, creates the HTTP server, attaches Socket.IO, initializes cron jobs, and starts listening.

### 2. EventBus → Socket.IO Bridge

The existing `eventBus.js` singleton is the central nervous system. Socket.IO subscribes to EventBus events — services never import `io` directly.

```javascript
// events/socketBridge.js
const eventBus = require('./eventBus');

module.exports = function initSocketBridge(io) {
  // Clinical alerts → physio room
  eventBus.on('checkin.completed', (data) => {
    if (data.clinicalNotes?.length > 0) {
      io.to('room:physio').emit('alert:clinical', {
        patientId: data.patientId,
        patientName: data.patientName,
        notes: data.clinicalNotes,
        timestamp: new Date().toISOString()
      });
    }
  });

  // Doctor visit note alerts → physio room
  eventBus.on('doctorNote.created', (data) => {
    io.to('room:physio').emit('alert:doctorNote', data);
  });

  // Absence alerts → admin room
  eventBus.on('absence.detected', (data) => {
    io.to('room:admin').emit('alert:absence', data);
  });

  // Low/zero balance alerts → admin room
  eventBus.on('balance.low', (data) => {
    io.to('room:admin').emit('alert:lowBalance', data);
  });

  eventBus.on('balance.zero', (data) => {
    io.to('room:admin').emit('alert:zeroBalance', data);
  });
};
```

**Critical rule:** Services emit domain events (`eventBus.emit('absence.detected', {...})`). The bridge translates to Socket.IO rooms. This preserves RTL-03 compliance: business logic is fully decoupled from transport.

### 3. Client-Side Socket.IO + Redux

**Use Redux middleware** — do NOT store the socket object in Redux state (non-serializable). The middleware initializes the socket, listens for events, and dispatches actions.

```javascript
// store/middleware/socketMiddleware.js
import { io } from 'socket.io-client';

const socketMiddleware = (store) => {
  let socket = null;

  return (next) => (action) => {
    switch (action.type) {
      case 'socket/connect': {
        const token = store.getState().auth.token;
        socket = io(import.meta.env.VITE_API_URL, {
          auth: { token },
          reconnection: true,
          reconnectionAttempts: Infinity,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
          randomizationFactor: 0.5
        });

        socket.on('connect', () => {
          if (socket.recovered) {
            // Connection state recovery succeeded — missed events auto-delivered
          } else {
            // Full resync: fetch alerts since last seen
            store.dispatch({ type: 'alerts/fetchCatchup' });
          }
          store.dispatch({ type: 'socket/connected' });
        });

        socket.on('alert:clinical', (data) => {
          store.dispatch({ type: 'alerts/received', payload: { ...data, type: 'clinical' } });
        });

        socket.on('alert:absence', (data) => {
          store.dispatch({ type: 'alerts/received', payload: { ...data, type: 'absence' } });
        });

        // ... other event listeners

        socket.on('disconnect', () => {
          store.dispatch({ type: 'socket/disconnected' });
        });

        socket.on('connect_error', (err) => {
          if (err.message === 'Invalid token') {
            store.dispatch({ type: 'auth/logout' });
          }
        });
        break;
      }

      case 'socket/disconnect':
        socket?.disconnect();
        socket = null;
        break;
    }

    return next(action);
  };
};
```

### 4. Alert Model & Deduplication

Separate `Alert` collection with compound index for deduplication:

```javascript
// models/Alert.js
const alertSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['absence', 'low_balance', 'zero_balance', 'clinical'],
    required: true,
    index: true
  },
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true,
    index: true
  },
  severity: {
    type: String,
    enum: ['info', 'warning', 'critical'],
    default: 'warning'
  },
  message: { type: String, required: true },
  messageAr: { type: String, default: null }, // Arabic translation
  status: {
    type: String,
    enum: ['active', 'acknowledged', 'resolved'],
    default: 'active'
  },
  resolvedAt: { type: Date, default: null },
  resolvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  resolutionAction: {
    type: String,
    enum: ['contacted', 'on_hold', null],
    default: null
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }, // SMS status, consecutive count, etc.
}, { timestamps: true });

// Deduplication: max one active alert per type per patient
alertSchema.index({ type: 1, patientId: 1, status: 1 });
// Dashboard query: all active alerts sorted by creation
alertSchema.index({ status: 1, createdAt: -1 });
```

**Deduplication pattern** — use `findOneAndUpdate` with `upsert`:

```javascript
async function createOrUpdateAlert(type, patientId, message) {
  return Alert.findOneAndUpdate(
    { type, patientId, status: 'active' },
    {
      $set: { message, severity: getSeverity(type) },
      $setOnInsert: { type, patientId, status: 'active' }
    },
    { upsert: true, new: true }
  );
}
```

### 5. Absence Detection Cron Job

```javascript
// jobs/absenceDetection.js
const cron = require('node-cron');
const AbsenceService = require('../services/AbsenceService');

function initAbsenceDetection() {
  // Run every 4 hours in Africa/Cairo timezone
  cron.schedule('0 */4 * * *', async () => {
    console.log('[Cron] Running absence detection...');
    try {
      await AbsenceService.detectAbsences();
    } catch (err) {
      console.error('[Cron] Absence detection failed:', err);
    }
  }, {
    timezone: 'Africa/Cairo'
  });

  console.log('[Cron] Absence detection scheduled (every 4h, Africa/Cairo)');
}
```

**AbsenceService algorithm:**
1. Query all active patients with non-empty `weeklySchedule`
2. Filter out `status: 'on_hold'` or `status: 'discharged'` (ABS-06)
3. For each patient, get last N scheduled days
4. Check Attendance records for those days (using `dayKey` compound index)
5. Skip days with `excusedAbsence: true` (ABS-05)
6. If 2+ consecutive scheduled days have no attendance → emit `absence.detected`
7. Deduplication: check if active absence alert already exists before creating

### 6. SMS via Twilio (EventBus-Mediated)

```javascript
// events/smsListener.js
const eventBus = require('./eventBus');

module.exports = function initSmsListener(twilioClient) {
  eventBus.on('absence.detected', async (data) => {
    if (process.env.SMS_ENABLED !== 'true') {
      console.log(`[SMS-DEV] Would send to ${data.phone}: ${data.message}`);
      return;
    }

    try {
      const msg = await twilioClient.messages.create({
        body: data.message,
        to: `+2${data.phone}`, // Egypt: +20 prefix, phone stored as 01xxxxxxxxx
        from: process.env.TWILIO_PHONE_NUMBER
      });
      console.log(`[SMS] Sent ${msg.sid} to ${data.phone}`);
    } catch (err) {
      console.error(`[SMS] Failed to send to ${data.phone}:`, err.code, err.message);
      // Update alert with SMS failure metadata — don't retry
      await AlertService.updateSmsStatus(data.alertId, 'failed', err.message);
    }
  });
};
```

**Egypt-specific E.164 conversion:** Egyptian mobile numbers are stored as `01xxxxxxxxx` (11 digits). For Twilio, prefix with `+2` → `+201xxxxxxxxx`. The leading `0` is part of the subscriber number in Egypt's numbering plan after the country code `+20`.

---

## Don't Hand-Roll

| Problem | Use Instead | Why |
|---------|-------------|-----|
| WebSocket connection management | Socket.IO v4 | Handles transport fallback, reconnection, rooms, namespaces |
| Reconnection with exponential backoff | Socket.IO client built-in | `reconnectionDelay`, `reconnectionDelayMax`, `randomizationFactor` are configurable defaults |
| Connection state recovery | Socket.IO `connectionStateRecovery` option | Built-in since v4.6 — auto-delivers missed packets on reconnect within `maxDisconnectionDuration` |
| Cron expression parsing + timezone | node-cron v4 | Native `timezone` option, `validate()` method |
| SMS delivery | Twilio SDK | `messages.create()` with E.164 format, built-in error codes |
| Alert deduplication | MongoDB `findOneAndUpdate` + compound index | Atomic upsert avoids race conditions |

---

## Common Pitfalls

### Socket.IO

1. **Calling `app.listen()` instead of `httpServer.listen()`** — Socket.IO needs the HTTP server reference. If you call `app.listen()`, Express creates its own HTTP server internally and Socket.IO can't attach to it. Must refactor to `http.createServer(app)` + `httpServer.listen()`.

2. **Storing socket object in Redux state** — Socket instances are non-serializable. Redux DevTools will break and state snapshots will fail. Use middleware or context instead.

3. **Forgetting CORS on Socket.IO constructor** — Socket.IO has its own CORS config separate from Express `cors()` middleware. Must configure `cors` in `new Server(httpServer, { cors: {...} })`.

4. **Not handling `connect_error` on client** — If JWT is expired/invalid, Socket.IO will silently retry forever. Must listen for `connect_error` and check error message to redirect to login.

5. **Room join on reconnect** — Socket.IO does NOT auto-rejoin rooms on reconnect (unless using connectionStateRecovery). The auth middleware must re-join rooms on each new connection.

### node-cron

6. **Not wrapping cron callback in try/catch** — Uncaught error in cron callback crashes the entire Node.js process. Always wrap in try/catch with error logging.

7. **Overlapping cron executions** — If absence detection takes >4h (unlikely but possible with large datasets), the next cron fires while previous is still running. Use an `isRunning` lock flag.

8. **Cron running in development** — Cron jobs should be disabled in development by default. Use `NODE_ENV` check or `CRON_ENABLED` flag.

### Twilio

9. **Trial account can only send to verified numbers** — During development with Twilio trial, you can only SMS numbers manually verified in the Twilio Console. Use `SMS_ENABLED=false` during dev to log instead.

10. **Egypt phone format: `+2` not `+20` prefix to stored numbers** — Patient phones are stored as `01xxxxxxxxx`. E.164 = `+20` + subscriber. Since stored number starts with `0`, and `0` is the trunk prefix, the correct conversion is `+2` + stored number = `+201xxxxxxxxx`. Alternatively, strip leading `0` and prefix `+20`: `+20` + `1xxxxxxxxx`. Both produce the same result.

11. **SMS failures should NOT throw** — Per D-15, SMS failures log + update alert metadata. Never let a Twilio error crash the absence detection pipeline.

### Render Deployment

12. **Render free-tier 15-min spin-down kills Socket.IO connections** — Mitigate with UptimeRobot health check pings every 5-10 minutes + client-side auto-reconnect. The existing `/health` endpoint is ready.

13. **Render free-tier 750h/month limit** — 750h ÷ 24h = 31.25 days. One service running 24/7 uses the entire budget. If running multiple services, they share the 750h pool.

14. **Cron jobs don't survive Render restarts** — node-cron is in-memory. If Render restarts the service, cron schedule reinitializes on startup (by design). No persistence needed — the cron recalculates state from the database on each run.

### Alert System

15. **Missing deduplication creates dashboard noise** — Without the compound index `{ type, patientId, status }`, the same patient can have multiple active absence alerts. Always check-before-create using atomic upsert.

16. **Resolved alerts should NOT be deleted** — Keep for audit history. Dashboard defaults to `{ status: 'active' }` filter.

---

## Code Examples

### Server Entry Point Refactor

```javascript
// server/src/server.js (NEW file — becomes package.json "main")
require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const app = require('./app');
const initSocketBridge = require('./events/socketBridge');
const initSmsListener = require('./events/smsListener');
const initAbsenceDetection = require('./jobs/absenceDetection');

const PORT = process.env.PORT || 3000;

// Create HTTP server (required for Socket.IO)
const httpServer = http.createServer(app);

// Initialize Socket.IO
const ALLOWED_ORIGINS = [
  process.env.FRONTEND_URL,
  'http://localhost:5173',
  'http://localhost:5174',
].filter(Boolean);

const io = new Server(httpServer, {
  cors: {
    origin: ALLOWED_ORIGINS,
    methods: ['GET', 'POST'],
    credentials: true
  },
  connectionStateRecovery: {
    maxDisconnectionDuration: 2 * 60 * 1000,
    skipMiddlewares: true,
  }
});

// Socket.IO JWT auth middleware
const jwt = require('jsonwebtoken');
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error('Authentication required'));
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    socket.user = decoded;
    next();
  } catch (err) {
    next(new Error('Invalid token'));
  }
});

// Connection handler
io.on('connection', (socket) => {
  const { role, userId } = socket.user;
  socket.join(`room:${role}`);
  socket.join(`user:${userId}`);
  console.log(`[Socket.IO] ${role} user ${userId} connected`);

  socket.on('disconnect', (reason) => {
    console.log(`[Socket.IO] User ${userId} disconnected: ${reason}`);
  });
});

// Initialize bridges and jobs
initSocketBridge(io);

// Initialize Twilio (conditional)
if (process.env.SMS_ENABLED === 'true') {
  const twilio = require('twilio');
  const twilioClient = twilio(
    process.env.TWILIO_ACCOUNT_SID,
    process.env.TWILIO_AUTH_TOKEN
  );
  initSmsListener(twilioClient);
} else {
  // Dev mode: log SMS instead of sending
  initSmsListener(null);
}

// Connect to MongoDB and start server
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB');

    // Initialize cron jobs after DB is ready
    if (process.env.CRON_ENABLED !== 'false') {
      initAbsenceDetection();
    }

    httpServer.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch(err => {
    console.error('MongoDB connection failed:', err);
    process.exit(1);
  });

// Export for testing
module.exports = { httpServer, io };
```

### REST Catch-Up Endpoint

```javascript
// controllers/AlertController.js
class AlertController {
  async getAlerts(req, res) {
    const { since, status = 'active', type } = req.query;
    const filter = {};

    if (status) filter.status = status;
    if (type) filter.type = type;
    if (since) filter.createdAt = { $gt: new Date(since) };

    // Role-based filtering
    if (req.user.role === 'physio') {
      filter.type = { $in: ['clinical'] };
    }

    const alerts = await AlertService.find(filter);
    res.json({ data: alerts });
  }

  async acknowledgeAlert(req, res) {
    const alert = await AlertService.acknowledge(req.params.id, req.user.id);
    res.json({ data: alert });
  }

  async resolveAlert(req, res) {
    const { action } = req.body; // 'contacted' or 'on_hold'
    const alert = await AlertService.resolve(req.params.id, req.user.id, action);
    res.json({ data: alert });
  }
}
```

### Vite Development Proxy for Socket.IO

```javascript
// vite.config.js — add to existing config
server: {
  proxy: {
    '/socket.io/': {
      target: 'http://localhost:3000',
      ws: true,
      changeOrigin: true,
    }
  }
}
```

### AbsenceService Core Algorithm

```javascript
// services/AbsenceService.js
class AbsenceService {
  async detectAbsences() {
    // 1. Get active patients with schedules
    const patients = await Patient.find({
      status: 'active',
      weeklySchedule: { $ne: [] }
    }).select('_id name phone weeklySchedule');

    for (const patient of patients) {
      await this._checkPatientAbsence(patient);
    }
  }

  async _checkPatientAbsence(patient) {
    const today = new Date();
    const scheduledDays = this._getLastNScheduledDays(patient.weeklySchedule, 3, today);

    let consecutiveMisses = 0;

    for (const day of scheduledDays) {
      const dayKey = format(day, 'yyyy-MM-dd');
      const attendance = await Attendance.findOne({
        patientId: patient._id,
        dayKey,
        excusedAbsence: { $ne: true }
      });

      if (!attendance) {
        consecutiveMisses++;
      } else {
        break; // Reset on attendance
      }
    }

    if (consecutiveMisses >= 2) {
      // Check for existing active alert (dedup)
      const existing = await Alert.findOne({
        type: 'absence',
        patientId: patient._id,
        status: 'active'
      });

      if (!existing) {
        const alert = await AlertService.create({
          type: 'absence',
          patientId: patient._id,
          severity: 'warning',
          message: `${patient.name} missed ${consecutiveMisses} consecutive sessions`,
        });

        eventBus.emit('absence.detected', {
          alertId: alert._id,
          patientId: patient._id,
          patientName: patient.name,
          phone: patient.phone,
          consecutiveMisses,
          message: `Your scheduled sessions were missed. Please contact Life Sport center.`
        });
      }
    }
  }
}
```

---

## File Structure

```
server/src/
├── server.js              (NEW — entry point, HTTP + Socket.IO + cron init)
├── app.js                 (EXISTING — Express app, no changes to routes/middleware)
├── events/
│   ├── eventBus.js        (EXISTING — singleton EventEmitter)
│   ├── socketBridge.js    (NEW — EventBus → Socket.IO room bridge)
│   └── smsListener.js     (NEW — EventBus → Twilio SMS bridge)
├── jobs/
│   └── absenceDetection.js (NEW — node-cron scheduled job)
├── models/
│   └── Alert.js           (NEW — alert schema with dedup index)
├── services/
│   ├── AbsenceService.js  (NEW — absence detection logic)
│   └── AlertService.js    (NEW — alert CRUD + dedup + lifecycle)
├── controllers/
│   └── AlertController.js (NEW — REST endpoints for catch-up + resolution)
└── routes/
    └── alerts.js          (NEW — /api/alerts routes)

client/src/
├── store/
│   ├── middleware/
│   │   └── socketMiddleware.js (NEW — Socket.IO ↔ Redux bridge)
│   └── slices/
│       └── alertSlice.js       (NEW — alert state management)
└── services/
    └── socketService.js        (NEW — Socket.IO client init helper)
```

---

## Deployment Considerations

### Render Free Tier

| Concern | Mitigation | Status |
|---------|-----------|--------|
| 15-min spin-down | UptimeRobot pinging `/health` every 5 min | Ready (endpoint exists) |
| WebSocket drops on spin-down | Client auto-reconnect + `connectionStateRecovery` + REST catch-up | Architecture handles |
| 750h/month limit | Single backend service = 744h/month (fits) | OK if only one service |
| Cron state lost on restart | Cron recalculates from DB each run — stateless by design | OK |
| Cold start delay | First request after spin-down takes 30-50s | Acceptable for <200 patients |

### Environment Variables (New)

```env
# Socket.IO
# (uses existing FRONTEND_URL, JWT_SECRET)

# Twilio
TWILIO_ACCOUNT_SID=ACxxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxxx
TWILIO_PHONE_NUMBER=+1xxxxxxxxx
SMS_ENABLED=false  # true in production

# Cron
CRON_ENABLED=true  # false to disable in dev
```

### Twilio Egypt Specifics

- E.164 format: `+201xxxxxxxxx` (strip leading 0 from stored `01xxxxxxxxx`, prefix `+20`)
- Trial account: only sends to verified numbers in Twilio Console
- No two-way SMS support in Egypt
- Marketing curfew: 21:00-09:00 (GMT+2) — absence alerts are informational, not marketing, but respect timing
- Alphanumeric Sender ID recommended for production deliverability

---

## Open Questions for Planning

1. **Should cron also emit `balance.low` / `balance.zero` events?** Currently these are only triggered on check-in. A cron sweep could catch balance changes from admin top-ups.
2. **SMS language:** Should absence SMS be bilingual (Arabic + English) or follow patient's preferred language? Currently no patient language preference field exists.
3. **Alert retention policy:** Keep resolved alerts forever or add TTL? For <200 patients, storage is negligible — recommend keeping forever for audit.

---

## RESEARCH COMPLETE

**Summary:** Phase 6 requires a server entry point refactor (`server.js` wrapping `app.js`), 6 new files (socketBridge, smsListener, absenceDetection job, Alert model, AlertService, AbsenceService), and a client-side Redux middleware for Socket.IO integration. The architecture is well-established: EventBus → Socket.IO bridge pattern for decoupling, `findOneAndUpdate` upsert for alert deduplication, node-cron with Africa/Cairo timezone for scheduled detection, and Twilio SDK with `SMS_ENABLED` flag for development/production toggle. No novel patterns needed — all are battle-tested.

**Confidence:** HIGH — all recommendations verified against official Socket.IO v4 docs, node-cron npm docs, Twilio Egypt guidelines, and MongoDB best practices.
