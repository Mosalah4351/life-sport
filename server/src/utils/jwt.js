const jwt = require('jsonwebtoken');

const JWT_ACCESS_EXPIRY = '8h'; // AUTH-02: 8-hour expiry (D-04)
const JWT_REFRESH_EXPIRY = '7d';

function getJwtSecret() {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET;
  }

  if (process.env.NODE_ENV === 'test') {
    return 'test-jwt-secret-minimum-32-characters';
  }

  throw new Error('JWT_SECRET environment variable is required');
}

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
    getJwtSecret(),
    {
      expiresIn: JWT_ACCESS_EXPIRY,
      algorithm: 'HS256'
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
    getJwtSecret(),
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
  return jwt.verify(token, getJwtSecret(), {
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
  return jwt.verify(token, getJwtSecret(), {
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
  getJwtSecret,
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  decodeToken
};
