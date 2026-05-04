const Alert = require('../models/Alert');

class AlertService {
  async createOrUpdateAlert({ type, patientId, message, messageAr, severity, metadata = {} }) {
    if (!type || !patientId || !message) {
      throw new Error('Type, patientId, and message are required for an alert.');
    }

    const mongoose = require('mongoose');
    const pid = typeof patientId === 'string' ? new mongoose.Types.ObjectId(patientId) : patientId;

    const result = await Alert.findOneAndUpdate(
      { type, patientId: pid, status: 'active' },
      {
        $set: { message, messageAr, severity, metadata },
        $setOnInsert: { type, patientId: pid, status: 'active' }
      },
      { upsert: true, new: true, runValidators: true }
    ).populate('patientId', 'name phone'); // nameAr doesn't exist yet
    return result;
  }

  async find(filter = {}) {
    return Alert.find(filter)
      .sort({ createdAt: -1 })
      .populate('patientId', 'name nameAr phone')
      .populate('resolvedBy', 'name');
  }

  async findForRole(role, filter = {}) {
    const roleFilter = { ...filter };

    if (role === 'physio') {
      roleFilter.type = { $in: ['clinical'] };
    }

    return this.find(roleFilter);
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
