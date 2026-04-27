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

// Import security and auth middleware
const securityGate = require('../middleware/security');
const authController = require('../controllers/auth.controller');

/**
 * POST /login - Authenticate user with phone and password
 * Protected by security gate middleware
 * Body: { phone, password }
 */
router.post('/login', securityGate, authController.login);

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

module.exports = router;