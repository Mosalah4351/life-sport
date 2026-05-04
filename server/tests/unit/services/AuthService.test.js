const AuthService = require('../../../src/services/AuthService');
const User = require('../../../src/models/User');
const Patient = require('../../../src/models/Patient');
const RefreshSession = require('../../../src/models/RefreshSession');
const AuditLog = require('../../../src/models/AuditLog');
const jwtUtils = require('../../../src/utils/jwt');

jest.mock('../../../src/models/User');
jest.mock('../../../src/models/Patient');
jest.mock('../../../src/models/RefreshSession');
jest.mock('../../../src/models/AuditLog');
jest.mock('../../../src/utils/jwt');

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('login', () => {
    it('should login successfully with correct credentials', async () => {
      const mockUser = {
        _id: 'user123',
        phone: '01012345678',
        role: 'admin',
        active: true,
        isLocked: jest.fn().mockReturnValue(false),
        comparePassword: jest.fn().mockResolvedValue(true),
        resetFailedAttempts: jest.fn(),
        save: jest.fn().mockResolvedValue(this)
      };

      User.findOne.mockResolvedValue(mockUser);
      Patient.findOne.mockResolvedValue({ _id: 'patient1' });
      jwtUtils.generateAccessToken.mockReturnValue('access_token');
      jwtUtils.generateRefreshToken.mockReturnValue('refresh_token');
      RefreshSession.create.mockResolvedValue({});
      AuditLog.create.mockResolvedValue({});

      const result = await AuthService.login('01012345678', 'password123');

      expect(result.accessToken).toBe('access_token');
      expect(result.refreshToken).toBe('refresh_token');
      expect(result.user.id).toBe('user123');
    });

    it('should throw error if user not found', async () => {
      User.findOne.mockResolvedValue(null);
      await expect(AuthService.login('01012345678', 'password')).rejects.toThrow('Invalid phone number or password');
    });

    it('should throw error if password invalid', async () => {
      const mockUser = {
        _id: 'user123',
        isLocked: jest.fn().mockReturnValue(false),
        comparePassword: jest.fn().mockResolvedValue(false),
        incrementFailedAttempts: jest.fn(),
        save: jest.fn().mockResolvedValue(this)
      };
      User.findOne.mockResolvedValue(mockUser);
      AuditLog.create.mockResolvedValue({});

      await expect(AuthService.login('01012345678', 'wrong')).rejects.toThrow('Invalid phone number or password');
      expect(mockUser.incrementFailedAttempts).toHaveBeenCalled();
    });

    it('should block patient login when the linked patient record is not active', async () => {
      const mockUser = {
        _id: 'user123',
        phone: '01012345678',
        role: 'patient',
        active: true,
        isLocked: jest.fn().mockReturnValue(false),
        comparePassword: jest.fn().mockResolvedValue(true)
      };

      User.findOne.mockResolvedValue(mockUser);
      Patient.findOne.mockResolvedValue(null);

      await expect(AuthService.login('01012345678', 'password123'))
        .rejects
        .toThrow('Account is inactive. Please contact an administrator.');
    });
  });

  describe('refreshAccessToken', () => {
    it('should return new access token if refresh token is valid', async () => {
      const mockDecoded = { sessionId: 'sess123' };
      const mockSession = { 
        userId: 'user123', 
        isActive: jest.fn().mockReturnValue(true) 
      };
      const mockUser = {
        _id: 'user123',
        role: 'patient',
        phone: '012',
        active: true
      };

      jwtUtils.verifyRefreshToken.mockReturnValue(mockDecoded);
      RefreshSession.findOne.mockResolvedValue(mockSession);
      User.findById.mockResolvedValue(mockUser);
      Patient.findOne.mockResolvedValue({ _id: 'patient1' });
      jwtUtils.generateAccessToken.mockReturnValue('new_access_token');

      const result = await AuthService.refreshAccessToken('valid_refresh_token');

      expect(result.accessToken).toBe('new_access_token');
    });
  });

  describe('logout', () => {
    it('should revoke session on logout', async () => {
      const mockDecoded = { sessionId: 'sess123' };
      const mockSession = { revoke: jest.fn(), save: jest.fn() };

      jwtUtils.verifyRefreshToken.mockReturnValue(mockDecoded);
      RefreshSession.findOne.mockResolvedValue(mockSession);

      const result = await AuthService.logout('valid_refresh_token');

      expect(result.success).toBe(true);
      expect(mockSession.revoke).toHaveBeenCalled();
    });
  });
});
