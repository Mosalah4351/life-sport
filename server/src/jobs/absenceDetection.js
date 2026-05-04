const cron = require('node-cron');
const AbsenceService = require('../services/AbsenceService');
const logger = require('../utils/logger');

function initAbsenceDetection() {
  cron.schedule('0 20 * * *', async () => {
    logger.info('[Cron] Running daily absence detection...');
    try {
      await AbsenceService.detectAbsences();
    } catch (err) {
      logger.error('[Cron] Absence detection failed:', err.message);
    }
  }, {
    timezone: 'Africa/Cairo'
  });

  logger.info('[Cron] Absence detection scheduled (Daily at 20:00, Africa/Cairo)');
}

module.exports = initAbsenceDetection;
