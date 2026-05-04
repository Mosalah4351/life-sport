const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticate } = require('../middleware/auth');
const { guard } = require('../middleware/rbac');

// Admin and receptionist (receptionist gets same summary for their dashboard)
router.get('/', authenticate, guard(['admin', 'receptionist']), dashboardController.getAdminDashboard);

// Physio only (or admin)
router.get('/physio', authenticate, guard(['admin', 'physio']), dashboardController.getPhysioDashboard);

module.exports = router;
