const express = require('express');
const router = express.Router();
const AlertController = require('../controllers/AlertController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', AlertController.getAlerts);
router.put('/:id/acknowledge', AlertController.acknowledgeAlert);
router.put('/:id/resolve', AlertController.resolveAlert);

module.exports = router;
