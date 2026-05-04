/**
 * Auth Routes
 * Phase 1: Auth & Security Foundation
 * 
 * Authentication API endpoints:
 * - POST /login - User login (with security gate per plan task 4)
 * - POST /refresh - Refresh access token
 * - POST /logout - Logout and revoke session
 */

const express = require('express');
const router = express.Router();

const securityGate = require('../middleware/security');
const { loginLimiter } = require('../middleware/rateLimit');
const { authenticate } = require('../middleware/auth');
const authController = require('../controllers/auth.controller');

/**
 * POST /login - Authenticate user with phone and password
 * Rate limited to 20 attempts per 15 minutes per IP
 * Body: { phone, password }
 */
router.post('/login', loginLimiter, securityGate, authController.login);

/**
 * POST /refresh - Refresh access token using refresh token
 * Cookies: refreshToken
 */
router.post('/refresh', authController.refresh);

/**
 * POST /logout - Logout and revoke session
 * Cookies: refreshToken
 */
router.post('/logout', authController.logout);

/**
 * POST /change-password - Change own password
 * Requires valid JWT. Body: { currentPassword, newPassword }
 */
router.post('/change-password', authenticate, authController.changePassword);

module.exports = router;