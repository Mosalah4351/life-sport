const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

class AdminService {
  /**
   * Create a new staff user account
   * @param {Object} payload - { phone, password, role, actorUserId }
   * @param {string} actorUserId - The admin user performing the action
   */
  async createStaff(payload, actorUserId) {
    // Validate required fields
    if (!payload.phone || !payload.password) {
      throw new Error('Phone and password are required');
    }

    // Validate role
    const validRoles = ['admin', 'physio'];
    const role = payload.role || 'admin';
    if (!validRoles.includes(role)) {
      throw new Error('Invalid role. Must be admin or physio');
    }

    // Create user - pre-save hook handles password hashing
    const user = new User({
      phone: payload.phone,
      password: payload.password,
      role: role,
      active: true
    });
    await user.save();

    // Audit logging: STAFF_ACCOUNT_CREATED
    await AuditLog.create({
      actionType: 'STAFF_ACCOUNT_CREATED',
      actorUserId: actorUserId,
      targetUserId: user._id,
      outcome: 'SUCCESS',
      metadata: { role: user.role, phone: user.phone }
    });

    // Return without password
    return { id: user._id.toString(), phone: user.phone, role: user.role };
  }

  /**
   * Reset password for a user
   * @param {string} userId - Target user ID
   * @param {string} newPassword - New password
   * @param {string} actorUserId - The admin user performing the action
   */
  async resetPassword(userId, newPassword, actorUserId) {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Update password - pre-save hook handles hashing automatically
    user.password = newPassword;
    await user.save();

    // Audit logging: PASSWORD_RESET
    await AuditLog.create({
      actionType: 'PASSWORD_RESET',
      actorUserId: actorUserId,
      targetUserId: user._id,
      outcome: 'SUCCESS',
      metadata: { resetForRole: user.role }
    });

    return { id: user._id.toString(), updated: true };
  }
}

module.exports = new AdminService();
