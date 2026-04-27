const express = require('express');
const router = express.Router();
const CompanyController = require('../controllers/CompanyController');
const { authenticate } = require('../middleware/auth');
const { guard } = require('../middleware/rbac');

router.use(authenticate);
router.use(guard(['admin']));

// Companies CRUD
router.post('/', CompanyController.createCompany.bind(CompanyController));
router.get('/', CompanyController.listCompanies.bind(CompanyController));
router.get('/:id', CompanyController.getCompany.bind(CompanyController));
router.patch('/:id', CompanyController.updateCompany.bind(CompanyController));

// Contracts (nested under company)
router.post('/:id/contracts', CompanyController.createContract.bind(CompanyController));
router.get('/:id/contracts', CompanyController.listContracts.bind(CompanyController));
router.patch('/:id/contracts/:contractId', CompanyController.deactivateContract.bind(CompanyController));

module.exports = router;
