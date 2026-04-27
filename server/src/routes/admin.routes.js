const express = require('express');
const router = express.Router();
const { createStaff, resetPassword, getAuditLogs } = require('../controllers/admin.controller');
const { guard } = require('../middleware/rbac');
const { authenticate } = require('../middleware/auth');

// All admin routes require authentication
router.use(authenticate);

// Admin can create staff accounts
router.post('/staff', guard(['admin']), createStaff);

// Admin can reset a user's password
router.post('/staff/reset-password', guard(['admin']), resetPassword);

// Admin can view audit logs
router.get('/audit-logs', guard(['admin']), getAuditLogs);

module.exports = router;
