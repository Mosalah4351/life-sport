const AdminService = require('../services/AdminService');
const AuditLog = require('../models/AuditLog');

function requireAuth(req, res) {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required' });
    return false;
  }
  return true;
}

async function createStaff(req, res) {
  try {
    if (!requireAuth(req, res)) return;
    const payload = req.body;
    const actorUserId = req.user._id;
    const result = await AdminService.createStaff(payload, actorUserId);
    res.status(201).json(result);
  } catch (error) {
    const status = error.message.includes('required') || error.message.includes('Invalid role') ? 400 : 500;
    res.status(status).json({ error: error.message });
  }
}

async function resetPassword(req, res) {
  try {
    if (!requireAuth(req, res)) return;
    const { userId, newPassword } = req.body;
    if (!userId || !newPassword) {
      return res.status(400).json({ error: 'userId and newPassword are required' });
    }
    const actorUserId = req.user._id;
    const result = await AdminService.resetPassword(userId, newPassword, actorUserId);
    res.status(200).json(result);
  } catch (error) {
    const status = error.message.includes('not found') ? 404 : 500;
    res.status(status).json({ error: error.message });
  }
}

async function getAuditLogs(req, res) {
  try {
    if (!requireAuth(req, res)) return;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      AuditLog.find()
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limit)
        .populate('actorUserId', 'phone role')
        .populate('targetUserId', 'phone role'),
      AuditLog.countDocuments()
    ]);

    res.json({
      logs,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function listStaff(req, res) {
  try {
    if (!requireAuth(req, res)) return;
    const staff = await AdminService.listStaff();
    res.json(staff);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function updateStaff(req, res) {
  try {
    if (!requireAuth(req, res)) return;
    const { id } = req.params;
    const actorUserId = req.user._id;
    const result = await AdminService.updateStaff(id, req.body, actorUserId);
    res.json(result);
  } catch (error) {
    const status = error.message.includes('not found') ? 404
      : error.message.includes('Invalid') || error.message.includes('Cannot') ? 400 : 500;
    res.status(status).json({ error: error.message });
  }
}

module.exports = {
  createStaff,
  listStaff,
  updateStaff,
  resetPassword,
  getAuditLogs
};
