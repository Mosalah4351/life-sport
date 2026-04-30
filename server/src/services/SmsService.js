const twilio = require('twilio');

class SmsService {
  constructor() {
    // Only initialize if credentials exist
    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
      this.client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    }
    this.fromNumber = process.env.TWILIO_PHONE_NUMBER;
  }

  /**
   * Format Egyptian phone numbers to E.164 format
   * e.g. 01012345678 -> +201012345678
   */
  formatEgyptianNumber(phone) {
    // If it already starts with +20, it's fine
    if (phone.startsWith('+20')) return phone;
    // Remove any leading zero
    if (phone.startsWith('0')) {
      return `+2${phone}`;
    }
    return `+20${phone}`;
  }

  async sendAbsenceWarning(phone, consecutiveMisses, patientName) {
    const formattedPhone = this.formatEgyptianNumber(phone);
    const body = `Life Sport Center: Dear ${patientName}, we noticed you missed ${consecutiveMisses} sessions. Please contact the clinic to reschedule.`;

    if (process.env.SMS_ENABLED === 'true') {
      try {
        if (!this.client) {
          throw new Error('Twilio client not initialized - missing credentials');
        }
        
        const message = await this.client.messages.create({
          body,
          from: this.fromNumber,
          to: formattedPhone
        });
        
        console.log(`[SMS] Sent absence warning to ${formattedPhone}. SID: ${message.sid}`);
        return { success: true, sid: message.sid };
      } catch (error) {
        console.error(`[SMS] Failed to send message to ${formattedPhone}:`, error);
        return { success: false, error: error.message };
      }
    } else {
      console.log(`[SMS MOCK] Would send to ${formattedPhone}: "${body}"`);
      return { success: true, mock: true };
    }
  }
}

module.exports = new SmsService();
