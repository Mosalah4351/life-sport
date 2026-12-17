/**
 * Life Sport Server - Express Application Entry Point
 * Phase 1: Auth & Security Foundation
 * 
 * Security middleware chain order (per RESEARCH.md):
 * cors → helmet → mongoSanitize → rateLimiter → auth → routes → errorHandler
 */

const express = require('express');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const logger = require('./utils/logger');
const { generalLimiter } = require('./middleware/rateLimit');

// Import security middleware
const securityGate = require('./middleware/security');
const headersMiddleware = require('./middleware/headers');

// Import routes
const authRoutes = require('./routes/auth.routes');
const adminRoutes = require('./routes/admin.routes');
const patientRoutes = require('./routes/patients');
const companyRoutes = require('./routes/companies');
const checkinRoutes = require('./routes/checkins');
const clinicalRoutes = require('./routes/clinical');
const alertRoutes = require('./routes/alerts');
const dashboardRoutes = require('./routes/dashboardRoutes');
const patientPortalRoutes = require('./routes/patientPortalRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Trust proxy for rate limiting behind reverse proxy
app.set('trust proxy', 1);

// Logging
app.use(morgan('dev'));

// ============================================
// Security Middleware (Task 1)
// ============================================

// CORS - must be first
// FRONTEND_URL may contain trailing slashes or a comma-separated list of origins;
// browsers always send the Origin header without a trailing slash.
const FRONTEND_ORIGINS = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((url) => url.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const ALLOWED_ORIGINS = [
  ...FRONTEND_ORIGINS,
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:5176',
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (curl, mobile apps, server-to-server)
    if (!origin) return callback(null, true);
    if (ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
    callback(new Error(`CORS: origin ${origin} not allowed`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Helmet security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:']
    }
  },
  crossOriginEmbedderPolicy: false
}));

// MongoDB sanitization - prevents NoSQL injection
app.use(mongoSanitize({
  replaceWith: '_',
  allowDots: true
}));

// Cookie parser for refresh token
app.use(cookieParser());

// JSON body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Custom security gate middleware
app.use(securityGate);

// Custom headers middleware
app.use(headersMiddleware);

// General API rate limiter after basic request parsing/security.
app.use('/api', generalLimiter);

// ============================================
// Routes
// ============================================

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/checkins', checkinRoutes);
app.use('/api/clinical', clinicalRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/portal', patientPortalRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err.message);
  
  if (res.headersSent) {
    return next(err);
  }
  
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production' 
      ? 'Internal server error' 
      : err.message
  });
});

// ============================================
// Start Server
// ============================================

// Export for testing
module.exports = app;

// Start server if run directly
if (require.main === module) {
  const server = app.listen(PORT, () => {
    logger.info(`Server running on port ${PORT}`);
    logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });
  
  module.exports.server = server;
}
