const express = require('express');
const router = express.Router();
const CompanyController = require('../controllers/CompanyController');
const { authenticate } = require('../middleware/auth');
const { guard } = require('../middleware/rbac');

router.use(authenticate);

// Companies CRUD — write operations admin-only; reads accessible to receptionist too
router.post('/', guard(['admin']), CompanyController.createCompany.bind(CompanyController));
router.get('/', guard(['admin', 'receptionist']), CompanyController.listCompanies.bind(CompanyController));
router.get('/:id', guard(['admin', 'receptionist']), CompanyController.getCompany.bind(CompanyController));
router.patch('/:id', guard(['admin']), CompanyController.updateCompany.bind(CompanyController));

// Contracts (nested under company)
router.post('/:id/contracts', guard(['admin']), CompanyController.createContract.bind(CompanyController));
router.get('/:id/contracts', guard(['admin', 'receptionist']), CompanyController.listContracts.bind(CompanyController));
router.patch('/:id/contracts/:contractId', guard(['admin']), CompanyController.deactivateContract.bind(CompanyController));

module.exports = router;
