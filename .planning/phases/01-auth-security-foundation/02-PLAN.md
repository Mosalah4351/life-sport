---
wave: 1
depends_on: [01]
requirements_addressed: [AUTH-01, AUTH-02, AUTH-03, AUTH-04]
files_modified:
  - server/src/services/AuthService.js
  - server/src/utils/jwt.js
  - server/src/utils/phone.js
autonomous: true
---

# Plan 02: Authentication Service and JWT Token Management

## Objective

Implement the AuthService with login, logout, and token refresh functionality. Create JWT utility functions for token generation and verification with explicit algorithm allowlisting. Implement phone number normalization for Egyptian format validation.

## Tasks

### Task 1: Create JWT utility functions

<read_first>
- .planning/phases/01-auth-security-foundation/01-RESEARCH.md (for JWT sign/verify patterns, algorithm allowlisting)
- .planning/REQUIREMENTS.md (for AUTH-02 JWT expiry requirements)
- .planning/phases/01-auth-security-foundation/01-CONTEXT.md (for D-04 8-hour expiry decision)
</read_first>

<action>
Create file `server/src/utils/jwt.js` with the following JWT utility functions:

```javascript
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_ACCESS_EXPIRY = '8h'; // AUTH-02: 8-hour expiry (D-04)
const JWT_REFRESH_EXPIRY = '7d';

/**
 * Generate access token with role claim
 * @param {Object} payload - User data to include in token
 * @returns {String} JWT access token
 */
function generateAccessToken(payload) {
  return jwt.sign(
    {
      userId: payload.userId,
      role: payload.role,
      phone: payload.phone
    },
    JWT_SECRET,
    {
      expiresIn: JWT_ACCESS_EXPIRY,
      algorithm: 'HS256' // Explicit algorithm pinning
    }
  );
}

/**
 * Generate refresh token
 * @param {String} sessionId - Unique session identifier
 * @returns {String} JWT refresh token
 */
function generateRefreshToken(sessionId) {
  return jwt.sign(
    { sessionId },
    JWT_SECRET,
    {
      expiresIn: JWT_REFRESH_EXPIRY,
      algorithm: 'HS256'
    }
  );
}

/**
 * Verify access token with explicit algorithm allowlisting
 * @param {String} token - JWT access token
 * @returns {Object} Decoded token payload
 * @throws {Error} If token is invalid or expired
 */
function verifyAccessToken(token) {
  return jwt.verify(token, JWT_SECRET, {
    algorithms: ['HS256'] // Explicit algorithm allowlisting
  });
}

/**
 * Verify refresh token with explicit algorithm allowlisting
 * @param {String} token - JWT refresh token
 * @returns {Object} Decoded token payload
 * @throws {Error} If token is invalid or expired
 */
function verifyRefreshToken(token) {
  return jwt.verify(token, JWT_SECRET, {
    algorithms: ['HS256']
  });
}

/**
 * Decode token without verification (for debugging only)
 * @param {String} token - JWT token
 * @returns {Object|null} Decoded token payload or null
 */
function decodeToken(token) {
  try {
    return jwt.decode(token);
  } catch (error) {
    return null;
  }
}

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  decodeToken
};
```
</action>

<acceptance_criteria>
- File `server/src/utils/jwt.js` exists
- File exports `generateAccessToken`, `generateRefreshToken`, `verifyAccessToken`, `verifyRefreshToken`, `decodeToken`
- `generateAccessToken` includes `userId`, `role`, `phone` in payload
- `generateAccessToken` uses `expiresIn: '8h'` (AUTH-02, D-04)
- `generateRefreshToken` includes `sessionId` in payload
- `generateRefreshToken` uses `expiresIn: '7d'`
- `verifyAccessToken` uses `algorithms: ['HS256']` (explicit allowlisting)
- `verifyRefreshToken` uses `algorithms: ['HS256']`
- All functions use `HS256` algorithm explicitly
</acceptance_criteria>

### Task 2: Create phone normalization utility

<read_first>
- .planning/phases/01-auth-security-foundation/01-RESEARCH.md (for libphonenumber-js usage)
- .planning/REQUIREMENTS.md (for AUTH-01 Egyptian phone format)
</read_first>

<action>
Create file `server/src/utils/phone.js` with the following phone utility functions:

```javascript
const libphonenumber = require('libphonenumber-js');

/**
 * Normalize Egyptian phone number to E.164 format
 * @param {String} phone - Phone number input
 * @returns {String|null} Normalized phone number or null if invalid
 */
function normalizePhone(phone) {
  if (!phone || typeof phone !== 'string') {
    return null;
  }

  // Remove spaces, dashes, parentheses
  const cleaned = phone.replace(/[\s\-\(\)]/g, '');

  // Check if already in Egyptian format (010x/011x/012x/015x + 8 digits)
  const egyptianRegex = /^(010|011|012|015)\d{8}$/;
  if (egyptianRegex.test(cleaned)) {
    return cleaned;
  }

  // Try parsing with libphonenumber-js
  try {
    const parsed = libphonenumber.parsePhoneNumber(phone, 'EG');
    if (parsed && parsed.isValid()) {
      return parsed.number;
    }
  } catch (error) {
    // Fall through to regex validation
  }

  return null;
}

/**
 * Validate Egyptian phone number
 * @param {String} phone - Phone number to validate
 * @returns {Boolean} True if valid Egyptian phone number
 */
function isValidEgyptianPhone(phone) {
  const normalized = normalizePhone(phone);
  if (!normalized) {
    return false;
  }

  // Egyptian format: 010x/011x/012x/015x + 8 digits
  const egyptianRegex = /^(010|011|012|015)\d{8}$/;
  return egyptianRegex.test(normalized);
}

/**
 * Format phone for display (with spaces for readability)
 * @param {String} phone - Phone number in E.164 format
 * @returns {String} Formatted phone number
 */
function formatPhoneForDisplay(phone) {
  if (!phone) {
    return '';
  }

  // Egyptian format: 010 1234 5678
  const match = phone.match(/^(\d{3})(\d{4})(\d{4})$/);
  if (match) {
    return `${match[1]} ${match[2]} ${match[3]}`;
  }

  return phone;
}

module.exports = {
  normalizePhone,
  isValidEgyptianPhone,
  formatPhoneForDisplay
};
```
</action>

<acceptance_criteria>
- File `server/src/utils/phone.js` exists
- File exports `normalizePhone`, `isValidEgyptianPhone`, `formatPhoneForDisplay`
- `normalizePhone` handles Egyptian format (010x/011x/012x/015x + 8 digits)
- `normalizePhone` uses libphonenumber-js for international format parsing
- `isValidEgyptianPhone` validates against regex `/^(010|011|012|015)\d{8}$/`
- `formatPhoneForDisplay` formats as "010 1234 5678"
</acceptance_criteria>

### Task 3: Create AuthService with login, logout, and refresh

<read_first>
- .planning/phases/01-auth-security-foundation/01-CONTEXT.md (for D-01, D-02, D-03, D-05, D-06, D-07, D-08 token lifecycle and lockout decisions)
- .planning/phases/01-auth-security-foundation/01-RESEARCH.md (for auth service patterns)
- .planning/REQUIREMENTS.md (for AUTH-01 through AUTH-04 requirements)
- server/src/models/User.js (for User model methods)
- server/src/models/RefreshSession.js (for RefreshSession model)
- server/src/utils/jwt.js (for JWT utilities)
- server/src/utils/phone.js (for phone normalization)
</read_first>

<action>
Create file `server/src/services/AuthService.js` with the following authentication service:

```javascript
const User = require('../models/User');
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
      phone: user.phone,
      role: user.role,
      active: user.active
    };
  }
}

module.exports = new AuthService();
```
</action>

<acceptance_criteria>
- File `server/src/services/AuthService.js` exists
- AuthService has `login`, `refreshAccessToken`, `logout`, `getUserById` methods
- `login` normalizes phone number using `normalizePhone`
- `login` checks account lockout state using `user.isLocked()`
- `login` throws generic lockout message (D-06)
- `login` increments failed attempts on password failure
- `login` resets failed attempts on success (D-05)
- `login` generates access token with 8-hour expiry (AUTH-02, D-04)
- `login` generates refresh token with 7-day expiry
- `login` creates RefreshSession with token hash
- `login` logs successful and failed login attempts to AuditLog
- `refreshAccessToken` verifies refresh token with explicit algorithm
- `refreshAccessToken` checks session is active
- `logout` revokes only current session (D-03)
- `logout` does not throw error for invalid tokens
</acceptance_criteria>

## Verification Criteria

- JWT utility functions generate and verify tokens with explicit algorithm allowlisting
- Phone normalization validates Egyptian format (010x/011x/012x/015x + 8 digits)
- AuthService implements login with phone/password verification
- AuthService implements account lockout after 5 failed attempts for 15 minutes (AUTH-04)
- AuthService resets failed attempts on successful login (D-05)
- AuthService generates access tokens with 8-hour expiry (AUTH-02, D-04)
- AuthService implements refresh token rotation (AUTH-03)
- AuthService implements logout that revokes only current session (D-03)
- AuthService logs all auth events to AuditLog

## Must-Haves (Goal-Backward Verification)

- Users can log in with Egyptian phone number and password (AUTH-01)
- System issues JWT token with role claim and 8-hour expiry (AUTH-02)
- System performs refresh token rotation on every new session (AUTH-03)
- System locks account for 15 minutes after 5 consecutive failed login attempts (AUTH-04)
- Lockout uses generic message (D-06)
- Failed attempts reset on successful login (D-05)
- Logout revokes only current session (D-03)
- Multi-device sessions allowed (D-02)
