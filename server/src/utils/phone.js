const libphonenumber = require('libphonenumber-js');

/**
 * Normalize Egyptian phone number to E.164 format
 * @param {String} phone - Phone number input
 * @returns {String|null} Normalized phone number or null if invalid
 */
function normalizePhone(phone) {
  if (!phone || typeof phone !== 'string') {
    return null;
  }

  // Remove spaces, dashes, parentheses
  const cleaned = phone.replace(/[\s\-\(\)]/g, '');

  // Check if already in Egyptian format (010x/011x/012x/015x + 8 digits)
  const egyptianRegex = /^(010|011|012|015)\d{8}$/;
  if (egyptianRegex.test(cleaned)) {
    return cleaned;
  }

  // Try parsing with libphonenumber-js, but always store/login using local Egyptian format.
  try {
    const parsed = libphonenumber.parsePhoneNumber(phone, 'EG');
    if (parsed && parsed.isValid() && parsed.country === 'EG') {
      const nationalNumber = parsed.nationalNumber || '';
      const local = nationalNumber.startsWith('0') ? nationalNumber : `0${nationalNumber}`;
      if (egyptianRegex.test(local)) {
        return local;
      }
    }
  } catch (error) {
    // Fall through to regex validation
  }

  return null;
}

/**
 * Validate Egyptian phone number
 * @param {String} phone - Phone number to validate
 * @returns {Boolean} True if valid Egyptian phone number
 */
function isValidEgyptianPhone(phone) {
  const normalized = normalizePhone(phone);
  if (!normalized) {
    return false;
  }

  // Egyptian format: 010x/011x/012x/015x + 8 digits
  const egyptianRegex = /^(010|011|012|015)\d{8}$/;
  return egyptianRegex.test(normalized);
}

/**
 * Format phone for display (with spaces for readability)
 * @param {String} phone - Phone number in E.164 format
 @returns {String} Formatted phone number
 */
function formatPhoneForDisplay(phone) {
  if (!phone) {
    return '';
  }

  // Egyptian format: 010 1234 5678
  const match = phone.match(/^(\d{3})(\d{4})(\d{4})$/);
  if (match) {
    return `${match[1]} ${match[2]} ${match[3]}`;
  }

  return phone;
}

module.exports = {
  normalizePhone,
  isValidEgyptianPhone,
  formatPhoneForDisplay
};
