const SmsService = require('../../../src/services/SmsService');
const twilio = require('twilio');

jest.mock('twilio');

describe('SmsService', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
    jest.clearAllMocks();
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  describe('formatEgyptianNumber', () => {
    it('should format 010 number correctly', () => {
      expect(SmsService.formatEgyptianNumber('01012345678')).toBe('+201012345678');
    });

    it('should handle already formatted numbers', () => {
      expect(SmsService.formatEgyptianNumber('+20112223334')).toBe('+20112223334');
    });
  });

  describe('sendAbsenceWarning', () => {
    it('should return mock success if SMS_ENABLED is false', async () => {
      process.env.SMS_ENABLED = 'false';
      const result = await SmsService.sendAbsenceWarning('010', 3, 'John');
      expect(result.mock).toBe(true);
    });

    it('should call twilio if SMS_ENABLED is true', async () => {
      process.env.SMS_ENABLED = 'true';
      process.env.TWILIO_ACCOUNT_SID = 'sid';
      process.env.TWILIO_AUTH_TOKEN = 'token';
      
      const mockCreate = jest.fn().mockResolvedValue({ sid: 'msg123' });
      const mockTwilio = jest.fn().mockReturnValue({
        messages: { create: mockCreate }
      });
      
      // Inject mock client manually for test
      SmsService.client = { messages: { create: mockCreate } };

      const result = await SmsService.sendAbsenceWarning('010', 3, 'John');

      expect(result.success).toBe(true);
      expect(mockCreate).toHaveBeenCalled();
    });
  });
});
