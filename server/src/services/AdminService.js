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

    // SEC-03: Role must be explicitly provided — no dangerous default
    if (!payload.role) {
      throw new Error('Role is required. Must be admin, physio, or receptionist');
    }
    const validRoles = ['admin', 'physio', 'receptionist'];
    const role = payload.role;
    if (!validRoles.includes(role)) {
      throw new Error('Invalid role. Must be admin, physio, or receptionist');
    }

    // SEC-04: Prevent duplicate phone numbers for staff accounts
    const existingUser = await User.findOne({ phone: payload.phone });
    if (existingUser) {
      throw new Error('Phone number already in use');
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
  /**
   * List all staff users (role != 'patient')
   */
  async listStaff() {
    const users = await User.find({ role: { $ne: 'patient' } })
      .select('-password')
      .sort({ createdAt: -1 });
    return users.map(u => ({
      id: u._id.toString(),
      phone: u.phone,
      name: u.name || null,
      role: u.role,
      active: u.active,
      createdAt: u.createdAt
    }));
  }

  /**
   * Update a staff member's role or active status
   * @param {string} staffId - Target user ID
   * @param {Object} updates - { role?, active? }
   * @param {string} actorUserId - The admin performing the action
   */
  async updateStaff(staffId, updates, actorUserId) {
    const user = await User.findById(staffId);
    if (!user) throw new Error('Staff member not found');
    if (user.role === 'patient') throw new Error('Cannot update patient accounts via staff endpoint');

    const allowed = {};
    if (updates.role !== undefined) {
      const validRoles = ['admin', 'physio', 'receptionist'];
      if (!validRoles.includes(updates.role)) throw new Error('Invalid role');
      allowed.role = updates.role;
    }
    if (updates.active !== undefined) {
      allowed.active = Boolean(updates.active);
    }
    if (updates.name !== undefined) {
      allowed.name = updates.name;
    }

    Object.assign(user, allowed);
    await user.save();

    await AuditLog.create({
      actionType: 'STAFF_ACCOUNT_CREATED', // reuse closest enum
      actorUserId,
      targetUserId: user._id,
      outcome: 'SUCCESS',
      metadata: { changes: allowed }
    });

    return { id: user._id.toString(), phone: user.phone, role: user.role, active: user.active, name: user.name };
  }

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
