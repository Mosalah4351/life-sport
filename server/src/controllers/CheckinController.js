const CheckinService = require('../services/CheckinService');

class CheckinController {
  /**
   * Handles the check-in request.
   * Dispatches to CheckinService for logic.
   */
  async checkIn(req, res) {
    try {
      const { patientId, method, override } = req.body;
      console.log('[CheckinController] Request body:', req.body);
      console.log('[CheckinController] User:', req.user);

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
      console.error('[CheckinController] Error:', err);
      return res.status(400).json({ error: err.message });
    }
  }
}

module.exports = new CheckinController();
