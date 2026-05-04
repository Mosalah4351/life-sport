const { normalizePhone, isValidEgyptianPhone } = require('../../../src/utils/phone');

describe('phone utils', () => {
  it('should normalize Egyptian E.164 numbers into local login format', () => {
    expect(normalizePhone('+201012345678')).toBe('01012345678');
    expect(isValidEgyptianPhone('+201012345678')).toBe(true);
  });

  it('should reject non-Egyptian mobile numbers', () => {
    expect(normalizePhone('+14155552671')).toBeNull();
    expect(isValidEgyptianPhone('+14155552671')).toBe(false);
  });
});
