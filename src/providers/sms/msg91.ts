import { AppError } from "@/lib/errors";
import { logger, maskPhone } from "@/lib/logger";
import type { SmsProvider } from "./types";

/**
 * MSG91 Flow API (template SMS; the DLT template must contain a variable named OTP).
 * PENDING-CONFIG: verify request fields against the client's MSG91 dashboard when credentials arrive.
 */
export function msg91Sms(authKey: string, templateId: string): SmsProvider {
  return {
    name: "msg91",
    async sendOtp(phone, code) {
      const res = await fetch("https://control.msg91.com/api/v5/flow", {
        method: "POST",
        headers: { authkey: authKey, "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({
          template_id: templateId,
          short_url: "0",
          recipients: [{ mobiles: phone.replace(/^\+/, ""), OTP: code }],
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) {
        logger.error("msg91_send_failed", { phone: maskPhone(phone), status: res.status });
        throw new AppError("INTERNAL", "Could not send the code right now. Please try again.");
      }
    },
  };
}
