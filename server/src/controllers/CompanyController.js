const CompanyService = require('../services/CompanyService');

class CompanyController {
  async createCompany(req, res) {
    try {
      const company = await CompanyService.createCompany(req.body);
      return res.status(201).json(company);
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  }

  async listCompanies(req, res) {
    try {
      const companies = await CompanyService.listCompanies();
      return res.json(companies);
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  async getCompany(req, res) {
    try {
      const company = await CompanyService.getCompanyById(req.params.id);
      return res.json(company);
    } catch (err) {
      if (err.message === 'Company not found') return res.status(404).json({ error: err.message });
      return res.status(500).json({ error: err.message });
    }
  }

  async updateCompany(req, res) {
    try {
      const company = await CompanyService.updateCompany(req.params.id, req.body);
      return res.json(company);
    } catch (err) {
      if (err.message === 'Company not found') return res.status(404).json({ error: err.message });
      return res.status(400).json({ error: err.message });
    }
  }

  async createContract(req, res) {
    try {
      const contract = await CompanyService.createContract(req.params.id, req.body);
      return res.status(201).json(contract);
    } catch (err) {
      if (err.message === 'Company not found') return res.status(404).json({ error: err.message });
      return res.status(400).json({ error: err.message });
    }
  }

  async listContracts(req, res) {
    try {
      const contracts = await CompanyService.listContractsByCompany(req.params.id);
      return res.json(contracts);
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  async deactivateContract(req, res) {
    try {
      const contract = await CompanyService.deactivateContract(
        req.params.id,
        req.params.contractId
      );
      return res.json(contract);
    } catch (err) {
      if (err.message === 'Contract not found') return res.status(404).json({ error: err.message });
      return res.status(400).json({ error: err.message });
    }
  }
}

module.exports = new CompanyController();
