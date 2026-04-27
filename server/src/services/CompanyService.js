const Company = require('../models/Company');
const Contract = require('../models/Contract');

class CompanyService {
  /**
   * Create a new company (BIL-01)
   */
  async createCompany(data) {
    const company = await Company.create({
      name: data.name,
      contactPerson: data.contactPerson
    });
    return company.toObject();
  }

  /**
   * List all companies with their active contracts (BIL-01)
   */
  async listCompanies() {
    const companies = await Company.find().sort({ createdAt: -1 });
    const result = await Promise.all(companies.map(async (company) => {
      const contracts = await Contract.find({ companyId: company._id }).sort({ createdAt: -1 });
      return { ...company.toObject(), contracts };
    }));
    return result;
  }

  /**
   * Get single company with contracts
   */
  async getCompanyById(id) {
    const company = await Company.findById(id);
    if (!company) throw new Error('Company not found');
    const contracts = await Contract.find({ companyId: id }).sort({ createdAt: -1 });
    return { ...company.toObject(), contracts };
  }

  /**
   * Update company info (BIL-01)
   */
  async updateCompany(id, data) {
    const allowed = ['name', 'contactPerson', 'active'];
    const update = {};
    allowed.forEach(f => { if (data[f] !== undefined) update[f] = data[f]; });
    const company = await Company.findByIdAndUpdate(id, update, { new: true });
    if (!company) throw new Error('Company not found');
    return company.toObject();
  }

  /**
   * Create contract for company (BIL-02, BIL-03)
   */
  async createContract(companyId, data) {
    const company = await Company.findById(companyId);
    if (!company) throw new Error('Company not found');
    const contract = await Contract.create({
      companyId,
      packageSize: data.packageSize,
      pricePerSession: data.pricePerSession
    });
    return contract.toObject();
  }

  /**
   * List contracts for a company (for cascading dropdown)
   */
  async listContractsByCompany(companyId) {
    const contracts = await Contract.find({ companyId, active: true }).sort({ createdAt: -1 });
    return contracts.map(c => c.toObject());
  }

  /**
   * Update contract (BIL-04: deactivate old, create new — never mutate price)
   * This deactivates the contract. To "update" pricing, create a new contract.
   */
  async deactivateContract(companyId, contractId) {
    const contract = await Contract.findOneAndUpdate(
      { _id: contractId, companyId },
      { active: false },
      { new: true }
    );
    if (!contract) throw new Error('Contract not found');
    return contract.toObject();
  }
}

module.exports = new CompanyService();
