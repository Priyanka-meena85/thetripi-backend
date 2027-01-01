import { z } from "zod";

/**
 * Indian mobile numbers only for launch. Accepts "9876543210", "+91 98765 43210", "09876543210",
 * "919876543210" and normalises to E.164 "+919876543210".
 */
export function normaliseIndianMobile(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  let local: string;
  if (digits.length === 10) local = digits;
  else if (digits.length === 11 && digits.startsWith("0")) local = digits.slice(1);
  else if (digits.length === 12 && digits.startsWith("91")) local = digits.slice(2);
  else return null;
  if (!/^[6-9]\d{9}$/.test(local)) return null;
  return `+91${local}`;
}

export const PhoneSchema = z
  .string()
  .trim()
  .max(20)
  .transform((v, ctx) => {
    const n = normaliseIndianMobile(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Enter a valid 10-digit Indian mobile number" });
      return z.NEVER;
    }
    return n;
  });
