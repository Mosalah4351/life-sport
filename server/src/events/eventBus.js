const { EventEmitter } = require('events');
const logger = require('../utils/logger');

const eventBus = new EventEmitter();

eventBus.on('error', (err) => {
  logger.error('[EventBus] Unhandled error:', err.message);
});

module.exports = eventBus;
