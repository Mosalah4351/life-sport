const express = require('express');
const router = express.Router();
const PatientController = require('../controllers/PatientController');
const { authenticate } = require('../middleware/auth');
const { guard } = require('../middleware/rbac');

// All patient routes require authentication
router.use(authenticate);

// Duplicate phone check (GET /api/patients/check-phone?phone=...)
router.get('/check-phone', guard(['admin', 'receptionist']), PatientController.checkDuplicatePhone.bind(PatientController));

// Patient CRUD
router.post('/', guard(['admin', 'receptionist']), PatientController.createPatient.bind(PatientController));
router.post('/force', guard(['admin', 'receptionist']), PatientController.createPatientForce.bind(PatientController));
router.get('/', guard(['admin', 'receptionist', 'physio']), PatientController.listPatients.bind(PatientController));
router.get('/:id', guard(['admin', 'receptionist', 'physio']), PatientController.getPatient.bind(PatientController));
router.patch('/:id', guard(['admin', 'receptionist']), PatientController.updatePatient.bind(PatientController));

// Balance and status
router.patch('/:id/balance', guard(['admin', 'receptionist']), PatientController.updateBalance.bind(PatientController));
router.patch('/:id/status', guard(['admin', 'receptionist']), PatientController.updateStatus.bind(PatientController));

module.exports = router;
