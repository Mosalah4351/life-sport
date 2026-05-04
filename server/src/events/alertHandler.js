const eventBus = require('./eventBus');
const AlertService = require('../services/AlertService');
const logger = require('../utils/logger');

/**
 * Handles cross-cutting alert logic triggered by system events.
 * This ensures that business events (like check-ins) automatically 
 * produce persistent Alert documents.
 */
function initAlertHandler() {
  // Listen for completed check-ins to handle balance alerts
  eventBus.on('checkin.completed', async (data) => {
    logger.info('[AlertHandler] Received checkin.completed');
    const { patientId, patientName, sessionBalance } = data;

    // Zero Balance Alert
    if (sessionBalance <= 0) {
      try {
        const alert = await AlertService.createOrUpdateAlert({
          type: 'zero_balance',
          patientId,
          severity: 'critical',
          message: `${patientName} has reached 0 sessions and requires a refill.`,
          messageAr: `وصل المريض ${patientName} لـ 0 جلسات ويحتاج لإعادة الشحن.`,
          metadata: { balance: sessionBalance }
        });
        
        // Emit standardized event for socket bridge
        eventBus.emit('alert.created', alert);
      } catch (err) {
        logger.error('[AlertHandler] Failed to create zero balance alert:', err.message);
      }
    } 
    // Low Balance Alert (Threshold <= 2)
    else if (sessionBalance <= 2) {
      try {
        const alert = await AlertService.createOrUpdateAlert({
          type: 'low_balance',
          patientId,
          severity: 'warning',
          message: `${patientName} has only ${sessionBalance} sessions left.`,
          messageAr: `لدى المريض ${patientName} عدد ${sessionBalance} جلسات فقط متبقية.`,
          metadata: { balance: sessionBalance }
        });

        // Emit standardized event for socket bridge
        eventBus.emit('alert.created', alert);
      } catch (err) {
        logger.error('[AlertHandler] Failed to create low balance alert:', err.message);
      }
    }
  });

  // Example: Handle clinical notes if they were meant to trigger persistent alerts
  // (Currently clinical notes are usually per-session, but if we want a dashboard alert)
  // eventBus.on('checkin.completed', ...) // logic already in socketBridge for live push
}

module.exports = initAlertHandler;
