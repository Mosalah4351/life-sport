const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticate } = require('../middleware/auth');
const { guard } = require('../middleware/rbac');

// Admin only dashboard
router.get('/', authenticate, guard(['admin', 'receptionist']), dashboardController.getAdminDashboard);

module.exports = router;
