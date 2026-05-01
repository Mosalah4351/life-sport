require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

const app = require('./src/app');
const connectDB = require('./src/config/database');
const initSocketBridge = require('./src/events/socketBridge');
const initAbsenceDetection = require('./src/jobs/absenceDetection');

const PORT = process.env.PORT || 3001;
const HOST = process.env.HOST || '0.0.0.0';

async function startServer() {
  try {
    await connectDB();

    const httpServer = http.createServer(app);
    
    // Initialize Socket.IO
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
        skipMiddlewares: true
      }
    });

    // Socket.IO authentication middleware
    io.use((socket, next) => {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication error'));
      }
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.user = decoded; // { id, role }
        next();
      } catch (err) {
        console.error('Socket authentication failed:', err.message);
        next(new Error('Authentication error'));
      }
    });

    io.on('connection', (socket) => {
      console.log(`Socket connected: ${socket.id} (User: ${socket.user.id}, Role: ${socket.user.role})`);
      
      // Add socket to role-based room
      if (socket.user.role) {
        socket.join(`room:${socket.user.role}`);
        console.log(`Socket ${socket.id} joined room:room:${socket.user.role}`);
      }

      socket.on('disconnect', () => {
        console.log(`Socket disconnected: ${socket.id}`);
      });
    });

    // Initialize EventBus -> Socket Bridge
    initSocketBridge(io);

    // Initialize cron jobs
    if (process.env.CRON_ENABLED !== 'false') {
      initAbsenceDetection();
    }

    const server = httpServer.listen(PORT, HOST, () => {
      console.log(`Life Sport API server running on http://${HOST}:${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`Health check: http://${HOST}:${PORT}/health`);
    });

    process.on('SIGTERM', () => gracefulShutdown(server));
    process.on('SIGINT', () => gracefulShutdown(server));

  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

function gracefulShutdown(server) {
  console.log('Received shutdown signal. Closing server...');
  server.close(() => {
    console.log('HTTP server closed.');
    process.exit(0);
  });
}

startServer();