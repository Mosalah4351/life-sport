const express = require('express');
const router = express.Router();
const { createStaff, listStaff, updateStaff, resetPassword, getAuditLogs } = require('../controllers/admin.controller');
const { guard } = require('../middleware/rbac');
const { authenticate } = require('../middleware/auth');

// All admin routes require authentication
router.use(authenticate);

// Admin can list, create, and update staff accounts
router.get('/staff', guard(['admin']), listStaff);
router.post('/staff', guard(['admin']), createStaff);
router.patch('/staff/:id', guard(['admin']), updateStaff);

// Admin can reset a user's password
router.post('/staff/reset-password', guard(['admin']), resetPassword);

// Admin can view audit logs
router.get('/audit-logs', guard(['admin']), getAuditLogs);

module.exports = router;
