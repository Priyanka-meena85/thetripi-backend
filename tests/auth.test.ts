import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { setSmsProviderForTests } from "@/providers/sms";
import { OTP_POLICY, currentUser, sendOtp, verifyOtp } from "@/services/auth.service";
import { resetDb, uniqueIp, uniquePhone } from "./helpers";

const outbox = new Map<string, string>();
setSmsProviderForTests({ name: "test", sendOtp: async (phone, code) => void outbox.set(phone, code) });
const code = (e: unknown) => (e instanceof AppError ? e.code : String(e));

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe("OTP login", () => {
  it("sends, verifies, creates a user and a usable session", async () => {
    const phone = uniquePhone();
    await sendOtp(phone, uniqueIp());
    const otp = outbox.get(phone)!;
    expect(otp).toMatch(/^\d{6}$/);
    const stored = await prisma.otpChallenge.findFirstOrThrow({ where: { phone } });
    expect(stored.codeHash).not.toContain(otp);

    const { user, token } = await verifyOtp(phone, otp, uniqueIp());
    expect(user.phone).toBe(phone);
    const req = new Request("http://x/api/auth/me", { headers: { authorization: `Bearer ${token}` } });
    expect((await currentUser(req))?.id).toBe(user.id);
  });

  it("rejects wrong codes, then locks out", async () => {
    const phone = uniquePhone();
    await sendOtp(phone, uniqueIp());
    const right = outbox.get(phone)!;
    const wrong = right === "000000" ? "111111" : "000000";
    for (let i = 0; i < OTP_POLICY.maxAttempts; i++) {
      await expect(verifyOtp(phone, wrong, uniqueIp())).rejects.toSatisfy((e) => code(e) === "OTP_INVALID");
    }
    await expect(verifyOtp(phone, right, uniqueIp())).rejects.toSatisfy((e) => code(e) === "OTP_TOO_MANY_ATTEMPTS");
  });

  it("a code works only once", async () => {
    const phone = uniquePhone();
    await sendOtp(phone, uniqueIp());
    const otp = outbox.get(phone)!;
    await verifyOtp(phone, otp, uniqueIp());
    await expect(verifyOtp(phone, otp, uniqueIp())).rejects.toSatisfy((e) => code(e) === "OTP_INVALID");
  });

  it("enforces resend cooldown and expiry", async () => {
    const phone = uniquePhone();
    const t0 = new Date();
    await sendOtp(phone, uniqueIp(), t0);
    await expect(sendOtp(phone, uniqueIp(), new Date(t0.getTime() + 5_000))).rejects.toSatisfy((e) => code(e) === "RATE_LIMITED");
    const later = new Date(t0.getTime() + (OTP_POLICY.ttlMinutes * 60 + 1) * 1000);
    await expect(verifyOtp(phone, outbox.get(phone)!, uniqueIp(), later)).rejects.toSatisfy((e) => code(e) === "OTP_EXPIRED");
  });
});
