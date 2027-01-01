import { logger, maskPhone } from "@/lib/logger";
import type { SmsProvider } from "./types";

/** Development only: prints the OTP to the server log instead of sending an SMS. env.ts forbids it in production. */
export const consoleSms: SmsProvider = {
  name: "console",
  async sendOtp(phone, code, ttlMinutes) {
    logger.info("dev_otp", { phone: maskPhone(phone), code, ttlMinutes, note: "console SMS provider: not sent" });
  },
};
