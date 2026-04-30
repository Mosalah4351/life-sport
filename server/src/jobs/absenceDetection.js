const cron = require('node-cron');
const AbsenceService = require('../services/AbsenceService');

function initAbsenceDetection() {
  // Run every day at 20:00 (8:00 PM) in Africa/Cairo timezone (ABS-01)
  cron.schedule('0 20 * * *', async () => {
    console.log('[Cron] Running daily absence detection...');
    try {
      await AbsenceService.detectAbsences();
    } catch (err) {
      console.error('[Cron] Absence detection failed:', err);
    }
  }, {
    timezone: 'Africa/Cairo'
  });

  console.log('[Cron] Absence detection scheduled (Daily at 20:00, Africa/Cairo)');
}

module.exports = initAbsenceDetection;
