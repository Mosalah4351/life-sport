const { EventEmitter } = require('events');

/**
 * EventBus singleton for internal service communication.
 * Primarily used to decouple check-in events from real-time pushes (Socket.IO) 
 * and other side effects (notifications, audit logging).
 */
const eventBus = new EventEmitter();

// Critical error listener to prevent process crashes on unhandled emitted 'error' events
eventBus.on('error', (err) => {
  console.error('[EventBus] Unhandled error:', err);
});

module.exports = eventBus;
