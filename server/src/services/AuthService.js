const User = require('../models/User');
const Patient = require('../models/Patient');
const RefreshSession = require('../models/RefreshSession');
const AuditLog = require('../models/AuditLog');
const crypto = require('crypto');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/jwt');
const { normalizePhone } = require('../utils/phone');

class AuthService {
  /**
   * Login user with phone and password
   * @param {String} phone - User's phone number
   * @param {String} password - User's password
   * @param {String} userAgent - User agent string
   * @param {String} ipAddress - IP address
   * @returns {Object} Login result with tokens and user data
   * @throws {Error} If login fails
   */
  async login(phone, password, userAgent = null, ipAddress = null) {
    // Normalize phone number
    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone) {
      throw new Error('Invalid phone number format');
    }

    // Find user by phone
    const user = await User.findOne({ phone: normalizedPhone });
    if (!user) {
      // D-08: May distinguish wrong phone vs wrong password
      throw new Error('Invalid phone number or password');
    }

    // Check if account is locked (AUTH-04)
    if (user.isLocked()) {
      // D-06: Generic lockout message (no sensitive detail leakage)
      throw new Error('Account locked. Please try again in 15 minutes or contact an administrator.');
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      // Increment failed attempts
      user.incrementFailedAttempts();
      await user.save();

      // Log failed login attempt
      await AuditLog.create({
        actionType: 'AUTH_LOCK',
        actorUserId: user._id,
        targetUserId: user._id,
        outcome: 'FAILURE',
        metadata: {
          phone: normalizedPhone,
          failedAttempts: user.failedAttempts
        }
      });

      // D-08: May distinguish wrong phone vs wrong password
      throw new Error('Invalid phone number or password');
    }

    // Check if user is active
    if (!user.active) {
      throw new Error('Account is inactive. Please contact an administrator.');
    }

    await this._assertRoleAccessIsActive(user);

    // Reset failed attempts on successful login (D-05)
    user.resetFailedAttempts();
    await user.save();

    // Generate session ID
    const sessionId = crypto.randomUUID();

    // Generate tokens
    const accessToken = generateAccessToken({
      userId: user._id.toString(),
      role: user.role,
      phone: user.phone
    });

    const refreshToken = generateRefreshToken(sessionId);

    // Hash refresh token for storage
    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');

    // Create refresh session (D-01: Secure + HttpOnly cookie storage)
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    const refreshSession = await RefreshSession.create({
      userId: user._id,
      sessionId,
      tokenHash,
      expiresAt,
      userAgent,
      ipAddress
    });

    // Log successful login
    await AuditLog.create({
      actionType: 'AUTH_UNLOCK',
      actorUserId: user._id,
      targetUserId: user._id,
      outcome: 'SUCCESS',
      metadata: {
        phone: normalizedPhone,
        sessionId
      }
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user._id.toString(),
        name: user.name || user.phone,
        phone: user.phone,
        role: user.role,
        active: user.active
      }
    };
  }

  /**
   * Refresh access token using refresh token
   * @param {String} refreshToken - Refresh token from cookie
   * @returns {Object} New access token
   * @throws {Error} If refresh fails
   */
  async refreshAccessToken(refreshToken) {
    if (!refreshToken) {
      throw new Error('Refresh token is required');
    }

    // Verify refresh token
    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch (error) {
      throw new Error('Invalid or expired refresh token');
    }

    // Find refresh session
    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    const refreshSession = await RefreshSession.findOne({
      sessionId: decoded.sessionId,
      tokenHash
    });

    if (!refreshSession || !refreshSession.isActive()) {
      throw new Error('Invalid or expired refresh token');
    }

    // Find user
    const user = await User.findById(refreshSession.userId);
    if (!user || !user.active) {
      throw new Error('User not found or inactive');
    }

    await this._assertRoleAccessIsActive(user);

    // Generate new access token
    const newAccessToken = generateAccessToken({
      userId: user._id.toString(),
      role: user.role,
      phone: user.phone
    });

    return {
      accessToken: newAccessToken,
      user: {
        id: user._id.toString(),
        name: user.name || user.phone,
        phone: user.phone,
        role: user.role,
        active: user.active
      }
    };
  }

  /**
   * Logout user (revoke current session only - D-03)
   * @param {String} refreshToken - Refresh token from cookie
   * @returns {Object} Logout result
   * @throws {Error} If logout fails
   */
  async logout(refreshToken) {
    if (!refreshToken) {
      throw new Error('Refresh token is required');
    }

    // Verify refresh token
    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch (error) {
      // Even if token is invalid, we don't throw error for logout
      return { success: true };
    }

    // Find and revoke refresh session
    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    const refreshSession = await RefreshSession.findOne({
      sessionId: decoded.sessionId,
      tokenHash
    });

    if (refreshSession) {
      refreshSession.revoke();
      await refreshSession.save();
    }

    return { success: true };
  }

  /**
   * Get user by ID
   * @param {String} userId - User ID
   * @returns {Object} User data
   * @throws {Error} If user not found
   */
  async getUserById(userId) {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    return {
      id: user._id.toString(),
      name: user.name || user.phone,
      phone: user.phone,
      role: user.role,
      active: user.active
    };
  }

  /**
   * Change own password (authenticated user)
   * @param {string} userId - User ID from JWT
   * @param {string} currentPassword - Must match stored password
   * @param {string} newPassword - New password (min 6 chars)
   */
  async changePassword(userId, currentPassword, newPassword) {
    if (!currentPassword || !newPassword) {
      throw new Error('Current password and new password are required');
    }
    if (newPassword.length < 6) {
      throw new Error('New password must be at least 6 characters');
    }

    const user = await User.findById(userId);
    if (!user) throw new Error('User not found');

    const isValid = await user.comparePassword(currentPassword);
    if (!isValid) throw new Error('Current password is incorrect');

    user.password = newPassword;
    await user.save();

    // Revoke all existing refresh sessions so old tokens are invalidated
    await RefreshSession.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );

    return { success: true };
  }

  async _assertRoleAccessIsActive(user) {
    if (user.role !== 'patient') {
      return;
    }

    const patientQuery = Patient.findOne({ userId: user._id, status: 'active' });
    const patient = typeof patientQuery.select === 'function'
      ? await patientQuery.select('_id')
      : await patientQuery;
    if (!patient) {
      throw new Error('Account is inactive. Please contact an administrator.');
    }
  }
}

module.exports = new AuthService();
