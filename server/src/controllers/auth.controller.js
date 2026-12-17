/**
 * Auth Controller
 * Phase 1: Auth & Security Foundation
 * 
 * Handles authentication endpoints:
 * - POST /login - User login with phone/password
 * - POST /refresh - Refresh access token
 * - POST /logout - Logout and revoke session
 */

const authService = require('../services/AuthService');

const IS_PROD = process.env.NODE_ENV === 'production';

// In production the frontend (Vercel) and API (Railway) are on different sites,
// so the refresh cookie must be SameSite=None; Secure to be sent cross-site.
const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: IS_PROD,
  sameSite: IS_PROD ? 'none' : 'strict',
  path: '/'
};

/**
 * Wrap async route handlers for error handling
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * POST /login - Authenticate user
 * Body: { phone, password }
 */
const login = asyncHandler(async (req, res) => {
  const { phone, password } = req.body;
  
  // Validate required fields
  if (!phone || !password) {
    return res.status(400).json({ 
      error: 'Phone number and password are required' 
    });
  }
  
  // Get client info for audit
  const userAgent = req.headers['user-agent'];
  const ipAddress = req.ip || req.connection.remoteAddress;
  
  // Attempt login
  const result = await authService.login(phone, password, userAgent, ipAddress);
  
  // Set refresh token in HttpOnly cookie
  res.cookie('refreshToken', result.refreshToken, {
    ...REFRESH_COOKIE_OPTIONS,
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });
  
  // Return access token and user data
  res.json({
    accessToken: result.accessToken,
    user: result.user
  });
});

/**
 * POST /refresh - Refresh access token
 * Cookies: refreshToken
 */
const refresh = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  
  if (!refreshToken) {
    return res.status(401).json({ error: 'Refresh token required' });
  }
  
  const result = await authService.refreshAccessToken(refreshToken);
  
  res.json({
    accessToken: result.accessToken,
    user: result.user
  });
});

/**
 * POST /logout - Revoke current session
 * Cookies: refreshToken
 */
const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  
  if (refreshToken) {
    await authService.logout(refreshToken);
  }
  
  // Clear refresh token cookie (must match the options used when setting it)
  res.clearCookie('refreshToken', REFRESH_COOKIE_OPTIONS);
  
  res.json({ success: true });
});

/**
 * POST /change-password — Change own password (requires JWT)
 * Body: { currentPassword, newPassword }
 */
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.user?._id || req.user?.id;

  if (!userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const result = await authService.changePassword(userId, currentPassword, newPassword);
  res.json(result);
});

module.exports = {
  login,
  refresh,
  logout,
  changePassword
};
