const express = require('express');
const router = express.Router();
const { createStaff, resetPassword } = require('../controllers/admin.controller');
const { guard } = require('../middleware/rbac');

// Admin can create staff accounts
router.post('/staff', guard(['admin']), createStaff);

// Admin can reset a user's password
router.post('/staff/reset-password', guard(['admin']), resetPassword);

module.exports = router;
