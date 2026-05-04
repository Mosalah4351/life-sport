const CheckinService = require('../services/CheckinService');
const logger = require('../utils/logger');

class CheckinController {
  /**
   * Handles the check-in request.
   * Dispatches to CheckinService for logic.
   */
  async checkIn(req, res) {
    try {
      const { patientId, method, override } = req.body;

      if (!patientId || !method) {
        return res.status(400).json({ error: 'patientId and method are required' });
      }

      // actorId is the ID of the authenticated user (admin or receptionist)
      const actorId = req.user._id;

      const result = await CheckinService.checkIn(patientId, method, actorId, override);

      // Return 200 for all valid business outcomes (success, warn, blocked)
      // The frontend handles the UI logic based on the status in the response body.
      return res.status(200).json(result);
    } catch (err) {
      logger.error('[CheckinController] Error:', err.message);
      return res.status(400).json({ error: err.message });
    }
  }
  /**
   * Get check-in history
   */
  async getHistory(req, res) {
    try {
      const { page, limit, filter } = req.query;
      const result = await CheckinService.getHistory(page, limit, filter);
      return res.status(200).json(result);
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  }

  async recordExcusedAbsence(req, res) {
    try {
      const { patientId, dayKey, reason } = req.body;
      const result = await CheckinService.recordExcusedAbsence(
        patientId,
        dayKey,
        req.user._id,
        reason
      );
      return res.status(201).json(result);
    } catch (err) {
      const status = err.message === 'Patient not found' ? 404 : 400;
      return res.status(status).json({ error: err.message });
    }
  }
}

module.exports = new CheckinController();
