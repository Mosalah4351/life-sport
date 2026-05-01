const express = require('express');
const router = express.Router();
const PatientController = require('../controllers/PatientController');
const { authenticate } = require('../middleware/auth');
const { guard } = require('../middleware/rbac');

// All patient routes require authentication
router.use(authenticate);
router.use(guard(['admin', 'receptionist', 'physio']));

// Duplicate phone check (GET /api/patients/check-phone?phone=...)
router.get('/check-phone', PatientController.checkDuplicatePhone.bind(PatientController));

// Patient CRUD
router.post('/', PatientController.createPatient.bind(PatientController));
router.post('/force', PatientController.createPatientForce.bind(PatientController));
router.get('/', PatientController.listPatients.bind(PatientController));
router.get('/:id', PatientController.getPatient.bind(PatientController));
router.patch('/:id', PatientController.updatePatient.bind(PatientController));

// Balance and status
router.patch('/:id/balance', PatientController.updateBalance.bind(PatientController));
router.patch('/:id/status', PatientController.updateStatus.bind(PatientController));

module.exports = router;
