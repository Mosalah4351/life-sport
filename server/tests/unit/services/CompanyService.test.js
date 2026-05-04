const CompanyService = require('../../../src/services/CompanyService');
const Company = require('../../../src/models/Company');
const Contract = require('../../../src/models/Contract');

jest.mock('../../../src/models/Company');
jest.mock('../../../src/models/Contract');

describe('CompanyService', () => {
  let companyId;
  let contractId;

  beforeEach(() => {
    companyId = 'company_id';
    contractId = 'contract_id';
    jest.clearAllMocks();
  });

  describe('createCompany', () => {
    it('should create a company', async () => {
      const mockData = { name: 'Test Corp', contactPerson: 'Alice' };
      const mockCompany = { ...mockData, toObject: jest.fn().mockReturnValue(mockData) };

      Company.create.mockResolvedValue(mockCompany);

      const result = await CompanyService.createCompany(mockData);

      expect(result.name).toBe('Test Corp');
      expect(Company.create).toHaveBeenCalled();
    });
  });

  describe('listCompanies', () => {
    it('should list all companies with contracts', async () => {
      const mockCompanies = [
        { _id: '1', name: 'Corp A', toObject: jest.fn().mockReturnValue({ _id: '1', name: 'Corp A' }) },
        { _id: '2', name: 'Corp B', toObject: jest.fn().mockReturnValue({ _id: '2', name: 'Corp B' }) }
      ];

      Company.find.mockReturnValue({ sort: jest.fn().mockResolvedValue(mockCompanies) });
      Contract.find.mockReturnValue({ sort: jest.fn().mockResolvedValue([]) });

      const result = await CompanyService.listCompanies();

      expect(result.length).toBe(2);
      expect(Contract.find).toHaveBeenCalledTimes(2);
    });
  });

  describe('getCompanyById', () => {
    it('should return company with contracts', async () => {
      Company.findById.mockResolvedValue({ _id: companyId, toObject: jest.fn().mockReturnValue({ _id: companyId }) });
      Contract.find.mockReturnValue({ sort: jest.fn().mockResolvedValue([{ _id: 'c1' }]) });

      const result = await CompanyService.getCompanyById(companyId);

      expect(result.contracts.length).toBe(1);
    });

    it('should throw if not found', async () => {
      Company.findById.mockResolvedValue(null);
      await expect(CompanyService.getCompanyById(companyId)).rejects.toThrow('Company not found');
    });
  });

  describe('updateCompany', () => {
    it('should update company info', async () => {
      const mockData = { name: 'Updated' };
      Company.findByIdAndUpdate.mockResolvedValue({ name: 'Updated', toObject: jest.fn().mockReturnValue({ name: 'Updated' }) });

      const result = await CompanyService.updateCompany(companyId, mockData);

      expect(result.name).toBe('Updated');
    });
  });

  describe('deactivateContract', () => {
    it('should mark contract as inactive', async () => {
      Contract.findOneAndUpdate.mockResolvedValue({ _id: contractId, active: false, toObject: jest.fn().mockReturnValue({ active: false }) });

      const result = await CompanyService.deactivateContract(companyId, contractId);

      expect(result.active).toBe(false);
    });
  });
});
