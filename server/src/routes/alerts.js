const express = require('express');
const router = express.Router();
const AlertController = require('../controllers/AlertController');
const { authenticate } = require('../middleware/auth');
const { guard } = require('../middleware/rbac');

router.use(authenticate);
router.use(guard(['admin', 'physio', 'receptionist']));

router.get('/', AlertController.getAlerts);
router.put('/:id/acknowledge', AlertController.acknowledgeAlert);
router.put('/:id/resolve', AlertController.resolveAlert);

module.exports = router;
