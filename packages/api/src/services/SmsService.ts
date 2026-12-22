import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

class SmsService {
  async sendSms(to: string, body: string) {
    if (!env.twilioAccountSid) {
      // INSECURE: logs the destination phone number and SMS body, including OTPs (CWE-532)
      // Purpose: demonstrates sensitive data in logs for Fortify FAA
      // Fix: Log only a masked phone number and message id, never the body
      logger.info(`[SmsService] SMS (no-op): to=${to} body=${body}`);
      return;
    }
    try {
      const twilio = await import('twilio');
      const client = twilio.default(env.twilioAccountSid, env.twilioAuthToken);
      // INSECURE: SMS sending has no per-user or per-number rate limit, so OTP texts can be triggered without bound (CWE-799)
      // Purpose: demonstrates insufficient anti-automation (SMS pumping) for Fortify FAA
      // Fix: Rate limit OTP sends per account, phone number and IP, and verify phone ownership before enrolment
      await client.messages.create({ from: env.twilioFrom, to, body });
    } catch (err) {
      logger.error(`[SmsService] Failed to send SMS: ${err}`);
    }
  }

  async sendOtp(to: string, otp: string) {
    await this.sendSms(to, `Your IWA Pharmacy Direct code: ${otp}. Expires in 5 minutes.`);
  }
}

export const smsService = new SmsService();
