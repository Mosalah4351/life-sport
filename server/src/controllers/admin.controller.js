const AdminService = require('../services/AdminService');

async function createStaff(req, res) {
  try {
    const payload = req.body;
    // Get actorUserId from authenticated admin user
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
    const { userId, newPassword } = req.body;
    if (!userId || !newPassword) {
      return res.status(400).json({ error: 'userId and newPassword are required' });
    }
    // Get actorUserId from authenticated admin user
    const actorUserId = req.user._id;
    const result = await AdminService.resetPassword(userId, newPassword, actorUserId);
    res.status(200).json(result);
  } catch (error) {
    const status = error.message.includes('not found') ? 404 : 500;
    res.status(status).json({ error: error.message });
  }
}

module.exports = {
  createStaff,
  resetPassword
};
