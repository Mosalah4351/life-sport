require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');

const app = require('./src/app');
const connectDB = require('./src/config/database');
const initSocketBridge = require('./src/events/socketBridge');
const initAlertHandler = require('./src/events/alertHandler');
const initAbsenceDetection = require('./src/jobs/absenceDetection');
const { getJwtSecret, verifyAccessToken } = require('./src/utils/jwt');
const logger = require('./src/utils/logger');

const PORT = process.env.PORT || 3001;
const HOST = process.env.HOST || '0.0.0.0';

async function startServer() {
  try {
    getJwtSecret();
    await connectDB();

    const httpServer = http.createServer(app);
    
    // Initialize Socket.IO
    const socketOrigins = (process.env.FRONTEND_URL || '')
      .split(',')
      .map((url) => url.trim().replace(/\/+$/, ''))
      .filter(Boolean);

    const io = new Server(httpServer, {
      cors: {
        origin: [
          ...socketOrigins,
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

    // Socket.IO authentication middleware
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

  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.id} (Role: ${socket.user.role})`);

    if (socket.user.role) {
      socket.join(`room:${socket.user.role}`);
      logger.info(`Socket ${socket.id} joined room:room:${socket.user.role}`);
    }

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: ${socket.id}`);
    });
  });

    // Initialize EventBus -> Alert & Socket Bridges
    initAlertHandler();
    initSocketBridge(io);

    // Initialize cron jobs
    if (process.env.CRON_ENABLED !== 'false') {
      initAbsenceDetection();
    }

  const server = httpServer.listen(PORT, HOST, () => {
    logger.info(`Life Sport API server running on http://${HOST}:${PORT}`);
    logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });

  process.on('SIGTERM', () => gracefulShutdown(server, io));
  process.on('SIGINT', () => gracefulShutdown(server, io));

  } catch (error) {
    logger.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

function gracefulShutdown(server, io) {
  logger.info('Received shutdown signal. Closing server...');
  io.close(() => {
    logger.info('Socket.IO server closed.');
  });
  server.close(async () => {
    await mongoose.connection.close(false);
    logger.info('HTTP server and MongoDB connection closed.');
    process.exit(0);
  });
}

startServer();
