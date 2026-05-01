const express = require('express');
const router = express.Router();
const patientPortalController = require('../controllers/patientPortalController');
const { authenticate } = require('../middleware/auth');
const { guard } = require('../middleware/rbac');

// Patient only portal
router.get('/me', authenticate, guard(['patient']), patientPortalController.getPortalData);

module.exports = router;
