# Frontend-Backend Linking Architecture

This document describes how the Life Sport frontend (React + Vite) is linked with the backend (Express.js + MongoDB), including HTTP API communication, WebSocket real-time updates, authentication flow, and deployment configuration.

## Architecture Overview

The project follows a **split-stack deployment**:
- **Frontend**: Vercel (React SPA)
- **Backend**: Render (Express.js API with persistent Socket.IO and node-cron)

```
┌─────────────────┐         HTTP/HTTPS          ┌─────────────────┐
│   React Client  │◄────────────────────────────►│  Express Server │
│   (Vercel)      │    Axios + JWT Auth         │   (Render)      │
└────────┬────────┘                               └────────┬────────┘
         │                                               │
         │ Socket.IO (WebSocket)                         │
         └───────────────────────────────────────────────┘
                         │
                         ▼
                  ┌─────────────┐
                  │  MongoDB    │
                  │   Atlas    │
                  └─────────────┘
```

## 1. HTTP API Communication

### 1.1 Frontend API Configuration

**File**: `client/src/services/api.js`

The frontend uses **Axios** as the HTTP client with a centralized configuration:

```javascript
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});
```

**Key Features**:
- **Base URL**: Configured via environment variable `VITE_API_URL`
- **Credentials**: Enabled for cookie-based refresh token handling
- **Request Interceptor**: Automatically attaches JWT access token to all requests
- **Response Interceptor**: Handles 401 errors with automatic token refresh

### 1.2 Request Interceptor (JWT Injection)

```javascript
api.interceptors.request.use(
  (config) => {
    const token = store.getState().auth.token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);
```

**How it works**:
1. Every outgoing HTTP request is intercepted
2. JWT access token is retrieved from Redux store (`authSlice`)
3. Token is attached as `Authorization: Bearer <token>` header
4. Backend validates token via authentication middleware

### 1.3 Response Interceptor (Token Refresh)

```javascript
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshRes = await axios.post(
          `${api.defaults.baseURL}/auth/refresh`,
          {},
          { withCredentials: true }
        );
        const { accessToken } = refreshRes.data;
        store.dispatch(loginSuccess({ accessToken, user: refreshRes.data.user }));
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch {
        store.dispatch(logout());
        return Promise.reject(error);
      }
    }
    return Promise.reject(error);
  }
);
```

**How it works**:
1. If a request fails with 401 (Unauthorized)
2. Attempts to refresh token via `/api/auth/refresh` endpoint
3. Uses HTTP-only cookie for refresh token (more secure than localStorage)
4. On success: updates Redux store and retries original request
5. On failure: dispatches logout action and redirects to login

### 1.4 Service Layer Pattern

Frontend API calls are organized through service modules:

**Example**: `client/src/services/patientService.js`
```javascript
import api from './api';

export const patientService = {
  list: (params) => api.get('/patients', { params }),
  getById: (id) => api.get(`/patients/${id}`),
  create: (data) => api.post('/patients', data),
  update: (id, data) => api.patch(`/patients/${id}`, data),
  // ... more methods
};
```

**Benefits**:
- Centralized API endpoint definitions
- Type-safe parameter passing
- Easy to mock for testing
- Consistent error handling

## 2. Backend API Configuration

### 2.1 Express App Setup

**File**: `server/src/app.js`

The Express application is configured with a security middleware chain:

```javascript
// Security middleware order (critical)
cors → helmet → mongoSanitize → rateLimiter → auth → routes → errorHandler
```

### 2.2 CORS Configuration

```javascript
const ALLOWED_ORIGINS = [
  process.env.FRONTEND_URL,
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:5176',
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
    callback(new Error(`CORS: origin ${origin} not allowed`));
  },
  credentials: true,  // Required for cookies
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
```

**Why credentials: true?**
- Required for HTTP-only refresh token cookies
- Allows cookies to be sent cross-origin (Vercel → Render)

### 2.3 Route Structure

**File**: `server/src/app.js`

```javascript
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/checkins', checkinRoutes);
app.use('/api/clinical', clinicalRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/portal', patientPortalRoutes);
```

**Example Route**: `server/src/routes/patients.js`
```javascript
const express = require('express');
const router = express.Router();
const PatientController = require('../controllers/PatientController');
const { authenticate } = require('../middleware/auth');
const { guard } = require('../middleware/rbac');

// All patient routes require authentication
router.use(authenticate);

router.get('/', guard(['admin', 'receptionist', 'physio']), 
  PatientController.listPatients.bind(PatientController));

router.post('/', guard(['admin', 'receptionist']), 
  PatientController.createPatient.bind(PatientController));

module.exports = router;
```

**Middleware Chain**:
1. `authenticate`: Verifies JWT token, attaches user to `req.user`
2. `guard`: Role-based access control (RBAC)
3. Controller: Business logic execution
4. Response: JSON data sent to frontend

## 3. WebSocket Real-time Communication

### 3.1 Socket.IO Server Setup

**File**: `server/index.js`

```javascript
const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: [
      process.env.FRONTEND_URL,
      'http://localhost:5173',
      'http://localhost:5174',
      'http://localhost:5175',
      'http://localhost:5176'
    ].filter(Boolean),
    credentials: true
  },
  connectionStateRecovery: {
    maxDisconnectionDuration: 2 * 60 * 1000,
    skipMiddlewares: false
  }
});
```

**Key Features**:
- **CORS**: Configured to allow frontend origins
- **Connection Recovery**: Automatically recovers missed events after disconnect
- **Credentials**: Enabled for cookie-based auth

### 3.2 Socket Authentication

```javascript
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) {
    return next(new Error('Authentication error'));
  }
  try {
    const decoded = verifyAccessToken(token);
    if (!['admin', 'physio', 'patient', 'receptionist'].includes(decoded.role)) {
      return next(new Error('Authentication error'));
    }
    socket.user = decoded;
    next();
  } catch (err) {
    logger.error('Socket authentication failed');
    next(new Error('Authentication error'));
  }
});
```

**How it works**:
1. Client sends JWT token during connection handshake
2. Server verifies token using same JWT logic as HTTP routes
3. User info is attached to socket object (`socket.user`)
4. Invalid tokens reject connection

### 3.3 Room-based Channels

```javascript
io.on('connection', (socket) => {
  if (socket.user.role) {
    socket.join(`room:${socket.user.role}`);
    logger.info(`Socket ${socket.id} joined room:room:${socket.user.role}`);
  }
});
```

**Purpose**: Role-based alert broadcasting
- Admins receive admin-specific alerts
- Physiotherapists receive clinical alerts
- Patients receive portal notifications

### 3.4 Socket.IO Client Setup

**File**: `client/src/services/socket.js`

```javascript
export const getSocket = (token) => {
  if (!token) return null;

  if (socket && socketToken !== token) {
    socket.auth = { token };
    socketToken = token;
    if (socket.connected) {
      socket.disconnect().connect();
    }
    return socket;
  }

  if (socket) return socket;
  
  const apiUrl = import.meta.env.VITE_API_URL || '/';
  const socketUrl = apiUrl.startsWith('http') ? new URL(apiUrl).origin : '/';
  socketToken = token;

  socket = io(socketUrl, {
    auth: { token },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });

  return socket;
};
```

**Features**:
- **Singleton Pattern**: Reuses existing socket connection
- **Token Updates**: Reconnects when token changes
- **Auto-reconnection**: Infinite retry with exponential backoff

### 3.5 Redux Socket Middleware

**File**: `client/src/store/middleware/socketMiddleware.js`

```javascript
const socketMiddleware = (store) => {
  return (next) => (action) => {
    switch (action.type) {
      case 'socket/connect': {
        const token = store.getState().auth.token;
        const socket = getSocket(token);
        
        socket.on('connect', () => {
          store.dispatch(fetchCatchupAlerts());
          checkinService.syncQueue().catch(() => {});
        });

        socket.on('alert:clinical', (data) => {
          store.dispatch(alertReceived({ ...data, type: 'clinical' }));
        });

        socket.on('alert:absence', (data) => {
          store.dispatch(alertReceived({ ...data, type: 'absence' }));
        });
        // ... more alert types
        break;
      }
    }
    return next(action);
  };
};
```

**How it works**:
1. Redux action triggers socket connection
2. Socket events dispatch Redux actions
3. UI updates automatically via Redux state changes
4. Offline queue sync on reconnection

## 4. Authentication Flow

### 4.1 Login Process

```
User enters credentials
       ↓
POST /api/auth/login
       ↓
Server validates credentials
       ↓
Server generates:
  - Access token (JWT, 8h expiry)
  - Refresh token (HTTP-only cookie, 7d expiry)
       ↓
Response: { accessToken, user }
       ↓
Frontend stores in Redux authSlice
       ↓
Socket.IO connects with access token
```

### 4.2 Token Refresh Flow

```
API request fails with 401
       ↓
Axios interceptor catches error
       ↓
POST /api/auth/refresh (with HTTP-only cookie)
       ↓
Server validates refresh token
       ↓
Server generates new access token
       ↓
Response: { accessToken, user }
       ↓
Update Redux store
       ↓
Retry original request with new token
```

### 4.3 Logout Process

```
User clicks logout
       ↓
Dispatch Redux logout action
       ↓
POST /api/auth/logout (clears HTTP-only cookie)
       ↓
Clear Redux store
       ↓
Disconnect Socket.IO
       ↓
Redirect to login page
```

## 5. Environment Configuration

### 5.1 Frontend Environment Variables

**File**: `client/.env` (not in git)

```bash
VITE_API_URL=https://lifesport-backend.onrender.com/api
```

**Usage in code**:
```javascript
const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
```

**Note**: Vite requires `VITE_` prefix for client-side env variables

### 5.2 Backend Environment Variables

**File**: `server/.env` (not in git)

```bash
PORT=3001
HOST=0.0.0.0
NODE_ENV=development

MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/lifesport
JWT_SECRET=your-secret-key-min-32-chars
FRONTEND_URL=https://lifesport-frontend.vercel.app

TWILIO_ACCOUNT_SID=your-twilio-account-sid
TWILIO_AUTH_TOKEN=your-twilio-auth-token
TWILIO_PHONE_NUMBER=+1234567890
```

**Example file**: `server/.env.example`

### 5.3 Development Proxy Configuration

**File**: `client/vite.config.js`

```javascript
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true
      },
      '/socket.io/': {
        target: 'http://localhost:3001',
        ws: true,
        changeOrigin: true
      }
    }
  }
})
```

**Purpose**: Avoids CORS issues during development by proxying API calls through Vite dev server

## 6. Data Flow Examples

### 6.1 Patient Registration Flow

```
User fills registration form
       ↓
React component calls patientService.create(data)
       ↓
Axios POST /api/patients with JWT in header
       ↓
Express middleware: authenticate → guard(['admin', 'receptionist'])
       ↓
PatientController.createPatient()
       ↓
PatientService.createPatient() (business logic)
       ↓
MongoDB: Patient.create()
       ↓
Response: { patient, qrCodeDataUrl }
       ↓
Frontend updates Redux patientSlice
       ↓
UI displays success message and QR code
```

### 6.2 Real-time Alert Flow

```
Service detects alert condition (e.g., low balance)
       ↓
AlertService.createAlert()
       ↓
EventBus.emit('alert:created', alert)
       ↓
SocketBridge listens to EventBus
       ↓
io.to(`room:${role}`).emit('alert:low_balance', alert)
       ↓
Client socket receives event
       ↓
Socket middleware dispatches alertReceived(action)
       ↓
Redux alertSlice updates state
       ↓
AlertContainer component re-renders with new alert
```

### 6.3 Offline Check-in Flow

```
User scans QR code (offline)
       ↓
Check-in data queued in IndexedDB (Dexie)
       ↓
User goes online
       ↓
Socket 'connect' event triggers
       ↓
checkinService.syncQueue()
       ↓
POST /api/checkins/batch (queued check-ins)
       ↓
Server processes batch and updates balances
       ↓
Frontend clears IndexedDB queue
       ↓
UI shows sync success
```

## 7. Deployment Architecture

### 7.1 Production URLs

- **Frontend**: `https://lifesport-frontend.vercel.app`
- **Backend**: `https://lifesport-backend.onrender.com`

### 7.2 Why Split Deployment?

**Vercel (Frontend)**:
- Optimized for static site deployment
- Global CDN for fast asset delivery
- Automatic HTTPS
- Preview deployments for PRs

**Render (Backend)**:
- Persistent process required for Socket.IO
- Supports node-cron for scheduled jobs
- Custom domain configuration
- Background worker support

### 7.3 Production Configuration

**Frontend `.env`**:
```bash
VITE_API_URL=https://lifesport-backend.onrender.com/api
```

**Backend `.env`**:
```bash
FRONTEND_URL=https://lifesport-frontend.vercel.app
PORT=3001
HOST=0.0.0.0
NODE_ENV=production
```

**CORS Configuration**:
- Backend only accepts requests from Vercel URL
- Credentials enabled for cookie-based auth
- Socket.IO CORS configured for Vercel URL

## 8. Security Considerations

### 8.1 JWT Security

- **Access Token**: Short-lived (8 hours), stored in Redux memory
- **Refresh Token**: Long-lived (7 days), HTTP-only cookie
- **Secret**: Minimum 32 characters, environment variable
- **Algorithm**: HS256 (HMAC-SHA256)

### 8.2 CORS Security

- **Origin Whitelist**: Only allowed frontend origins
- **Credentials**: Required for cookie-based refresh
- **Methods**: Limited to necessary HTTP verbs
- **Headers**: Only Content-Type and Authorization allowed

### 8.3 Socket.IO Security

- **Authentication**: JWT verification on connection
- **Role-based Rooms**: Users only join their role's room
- **Rate Limiting**: Applied to HTTP endpoints
- **Sanitization**: MongoDB injection prevention

## 9. Troubleshooting

### 9.1 Common Issues

**CORS Errors**:
- Check `FRONTEND_URL` in backend `.env`
- Verify Vercel deployment URL is in CORS whitelist
- Ensure `credentials: true` in both CORS and Axios config

**Socket Connection Failures**:
- Verify JWT token is valid and not expired
- Check Socket.IO CORS configuration
- Ensure Render backend is running (not spun down)

**401 Unauthorized**:
- Check token refresh logic in Axios interceptor
- Verify HTTP-only cookie is being sent
- Ensure JWT_SECRET matches between environments

### 9.2 Debug Mode

**Enable Socket.IO logging**:
```javascript
// client/src/services/socket.js
socket = io(socketUrl, {
  auth: { token },
  debug: true,  // Enable debug logs
});
```

**Enable Axios logging**:
```javascript
// client/src/services/api.js
api.interceptors.request.use((config) => {
  console.log('API Request:', config.method?.toUpperCase(), config.url);
  return config;
});
```

## 10. Summary

The frontend-backend linking in Life Sport is built on:

1. **HTTP API**: Axios with JWT auth and automatic token refresh
2. **WebSocket**: Socket.IO for real-time alerts and updates
3. **Security**: CORS, JWT, RBAC, and HTTP-only cookies
4. **State Management**: Redux for client-side state and API integration
5. **Deployment**: Split stack (Vercel + Render) for optimal performance

This architecture provides a secure, scalable, and real-time capable foundation for the physical therapy clinic management system.
