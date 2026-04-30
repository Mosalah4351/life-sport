const Alert = require('../models/Alert');

class AlertService {
  async createOrUpdateAlert({ type, patientId, message, messageAr, severity, metadata = {} }) {
    if (!type || !patientId || !message) {
      throw new Error('Type, patientId, and message are required for an alert.');
    }

    return Alert.findOneAndUpdate(
      { type, patientId, status: 'active' },
      {
        $set: { message, messageAr, severity, metadata },
        $setOnInsert: { type, patientId, status: 'active' }
      },
      { upsert: true, new: true, runValidators: true }
    );
  }

  async find(filter = {}) {
    return Alert.find(filter)
      .sort({ createdAt: -1 })
      .populate('patientId', 'name nameAr phone')
      .populate('resolvedBy', 'name');
  }

  async acknowledge(alertId, userId) {
    if (!alertId) {
      throw new Error('Alert ID is required.');
    }
    const alert = await Alert.findOneAndUpdate(
      { _id: alertId, status: 'active' },
      { status: 'acknowledged' },
      { new: true }
    );
    if (!alert) {
      throw new Error('Alert not found or not active.');
    }
    return alert;
  }

  async resolve(alertId, userId, action) {
    if (!alertId) {
      throw new Error('Alert ID is required.');
    }
    const alert = await Alert.findByIdAndUpdate(
      alertId,
      { 
        status: 'resolved', 
        resolvedAt: new Date(),
        resolvedBy: userId,
        resolutionAction: action
      },
      { new: true }
    );
    if (!alert) {
      throw new Error('Alert not found.');
    }
    return alert;
  }
}

module.exports = new AlertService();
