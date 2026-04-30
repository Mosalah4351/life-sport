const AlertService = require('../services/AlertService');

class AlertController {
  async getAlerts(req, res) {
    try {
      const { since, status = 'active', type } = req.query;
      const filter = {};

      if (status) filter.status = status;
      if (type) filter.type = type;
      if (since) filter.createdAt = { $gt: new Date(since) };

      // Role-based filtering
      if (req.user.role === 'physio') {
        // Physios only see clinical alerts
        filter.type = { $in: ['clinical'] };
      }

      const alerts = await AlertService.find(filter);
      res.json({ success: true, data: alerts });
    } catch (error) {
      console.error('Error fetching alerts:', error);
      res.status(500).json({ success: false, error: 'Failed to fetch alerts' });
    }
  }

  async acknowledgeAlert(req, res) {
    try {
      const alert = await AlertService.acknowledge(req.params.id, req.user.id);
      res.json({ success: true, data: alert });
    } catch (error) {
      console.error('Error acknowledging alert:', error);
      res.status(400).json({ success: false, error: error.message });
    }
  }

  async resolveAlert(req, res) {
    try {
      const { action } = req.body; // 'contacted' or 'on_hold'
      const alert = await AlertService.resolve(req.params.id, req.user.id, action);
      res.json({ success: true, data: alert });
    } catch (error) {
      console.error('Error resolving alert:', error);
      res.status(400).json({ success: false, error: error.message });
    }
  }
}

module.exports = new AlertController();
