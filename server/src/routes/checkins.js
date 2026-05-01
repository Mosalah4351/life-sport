const express = require('express');
const router = express.Router();
const CheckinController = require('../controllers/CheckinController');
const { authenticate } = require('../middleware/auth');
const { guard } = require('../middleware/rbac');

// All check-in routes require authentication
router.use(authenticate);

/**
 * @route POST /api/checkins
 * @desc Perform a patient check-in
 * @access admin, receptionist
 */
router.post(
  '/', 
  guard(['admin', 'receptionist']), 
  CheckinController.checkIn.bind(CheckinController)
);

module.exports = router;
