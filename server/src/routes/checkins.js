const express = require('express');
const router = express.Router();
const CheckinController = require('../controllers/CheckinController');
const { authenticate } = require('../middleware/auth');
const { guard } = require('../middleware/rbac');

// All check-in routes require authentication
router.use(authenticate);

/**
 * @route GET /api/checkins/history
 * @desc Get check-in history
 * @access admin, receptionist
 */
router.get(
  '/history',
  guard(['admin', 'receptionist', 'physio']),
  CheckinController.getHistory.bind(CheckinController)
);

/**
 * @route POST /api/checkins/excused
 * @desc Record an excused absence for a scheduled day
 * @access admin
 */
router.post(
  '/excused',
  guard(['admin', 'receptionist']),
  CheckinController.recordExcusedAbsence.bind(CheckinController)
);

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
