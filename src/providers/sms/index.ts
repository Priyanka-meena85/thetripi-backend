import { env } from "@/lib/env";
import { consoleSms } from "./console";
import { msg91Sms } from "./msg91";
import type { SmsProvider } from "./types";

let override: SmsProvider | undefined;

export function smsProvider(): SmsProvider {
  if (override) return override;
  const e = env();
  switch (e.SMS_PROVIDER) {
    case "msg91":
      return msg91Sms(e.MSG91_AUTH_KEY!, e.MSG91_TEMPLATE_ID!);
    case "console":
      return consoleSms;
  }
}

/** Tests only. */
export function setSmsProviderForTests(p: SmsProvider | undefined): void {
  override = p;
}

export type { SmsProvider };
