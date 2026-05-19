const AdminService = require('../../../src/services/AdminService');
const User = require('../../../src/models/User');
const AuditLog = require('../../../src/models/AuditLog');

jest.mock('../../../src/models/User');
jest.mock('../../../src/models/AuditLog');

describe('AdminService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createStaff', () => {
    it('should create staff account successfully', async () => {
      const mockSave = jest.fn().mockResolvedValue({ _id: 'u123', phone: '010', role: 'admin' });
      User.mockImplementation(() => ({
        save: mockSave,
        _id: 'u123',
        phone: '010',
        role: 'admin'
      }));
      AuditLog.create.mockResolvedValue({});

      const result = await AdminService.createStaff({ phone: '010', password: '12345678', role: 'admin' }, 'admin1');

      expect(mockSave).toHaveBeenCalled();
      expect(AuditLog.create).toHaveBeenCalled();
      expect(result.id).toBe('u123');
    });

    it('should allow admins to create receptionist accounts', async () => {
      const mockSave = jest.fn().mockResolvedValue({ _id: 'u124', phone: '011', role: 'receptionist' });
      User.mockImplementation((payload) => ({
        ...payload,
        save: mockSave,
        _id: 'u124'
      }));
      AuditLog.create.mockResolvedValue({});

      const result = await AdminService.createStaff(
        { phone: '011', password: '12345678', role: 'receptionist' },
        'admin1'
      );

      expect(mockSave).toHaveBeenCalled();
      expect(result.role).toBe('receptionist');
      expect(AuditLog.create).toHaveBeenCalledWith(expect.objectContaining({
        metadata: expect.objectContaining({ role: 'receptionist' })
      }));
    });

    it('should throw if role is invalid', async () => {
      await expect(AdminService.createStaff({ phone: '010', password: '123', role: 'hacker' }, 'admin1'))
        .rejects.toThrow('Invalid role');
    });
  });

  describe('resetPassword', () => {
    it('should reset password for user', async () => {
      const mockUser = {
        _id: 'u123',
        role: 'physio',
        save: jest.fn().mockResolvedValue(this)
      };
      User.findById.mockResolvedValue(mockUser);
      AuditLog.create.mockResolvedValue({});

      const result = await AdminService.resetPassword('u123', 'newpass', 'admin1');

      expect(mockUser.password).toBe('newpass');
      expect(mockUser.save).toHaveBeenCalled();
      expect(result.updated).toBe(true);
    });
  });
});
