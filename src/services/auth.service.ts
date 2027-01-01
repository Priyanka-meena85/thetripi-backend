import type { User } from "@/generated/prisma/client";
import { SESSION_COOKIE, readCookie } from "@/lib/cookies";
import { hmac, randomOtp, randomToken, safeEqualHex, sha256 } from "@/lib/crypto";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { AppError, unauthorized } from "@/lib/errors";
import { logger, maskPhone } from "@/lib/logger";
import { limiters } from "@/lib/rate-limit";
import { otpModel } from "@/models/otp.model";
import { sessionModel } from "@/models/session.model";
import { userModel } from "@/models/user.model";
import { smsProvider } from "@/providers/sms";

export const OTP_POLICY = {
  length: 6,
  ttlMinutes: 5,
  maxAttempts: 5,
  resendCooldownSeconds: 30,
  maxSendsPerHour: 5,
} as const;

const codeHash = (phone: string, code: string) => hmac(env().OTP_PEPPER, `${phone}:${code}`);

export async function sendOtp(phone: string, ip: string, now = new Date()) {
  limiters.otpSendPerIp.consume(`otp-send:${ip}`);

  const latest = await otpModel.latest(prisma, phone);
  if (latest) {
    const elapsed = (now.getTime() - latest.createdAt.getTime()) / 1000;
    if (elapsed < OTP_POLICY.resendCooldownSeconds) {
      const retry = Math.ceil(OTP_POLICY.resendCooldownSeconds - elapsed);
      throw new AppError("RATE_LIMITED", `Please wait ${retry}s before requesting another code`, {
        retryAfterSeconds: retry,
      }, { "Retry-After": String(retry) });
    }
  }
  const sentLastHour = await otpModel.countSince(prisma, phone, new Date(now.getTime() - 60 * 60 * 1000));
  if (sentLastHour >= OTP_POLICY.maxSendsPerHour) {
    throw new AppError("RATE_LIMITED", "Too many codes requested for this number. Try again in an hour.", {
      retryAfterSeconds: 3600,
    });
  }

  const code = randomOtp(OTP_POLICY.length);
  const expiresAt = new Date(now.getTime() + OTP_POLICY.ttlMinutes * 60 * 1000);
  await prisma.$transaction(async (tx) => {
    await otpModel.invalidateOpen(tx, phone);
    await otpModel.create(tx, { phone, codeHash: codeHash(phone, code), expiresAt, ip });
  });
  await smsProvider().sendOtp(phone, code, OTP_POLICY.ttlMinutes);
  logger.info("otp_sent", { phone: maskPhone(phone), provider: smsProvider().name });

  return {
    expiresInSeconds: OTP_POLICY.ttlMinutes * 60,
    resendInSeconds: OTP_POLICY.resendCooldownSeconds,
  };
}

export async function verifyOtp(phone: string, code: string, ip: string, now = new Date()) {
  limiters.otpVerifyPerIp.consume(`otp-verify:${ip}`);

  const challenge = await otpModel.latest(prisma, phone);
  if (!challenge || challenge.consumedAt) {
    throw new AppError("OTP_INVALID", "Request a new code to continue");
  }
  if (challenge.expiresAt <= now) throw new AppError("OTP_EXPIRED", "This code has expired. Request a new one.");

  const allowed = await otpModel.registerAttempt(prisma, challenge.id, OTP_POLICY.maxAttempts);
  if (!allowed) throw new AppError("OTP_TOO_MANY_ATTEMPTS", "Too many wrong attempts. Request a new code.");

  if (!safeEqualHex(challenge.codeHash, codeHash(phone, code))) {
    const attemptsLeft = Math.max(OTP_POLICY.maxAttempts - (challenge.attempts + 1), 0);
    throw new AppError("OTP_INVALID", "Incorrect code. Try again.", { attemptsLeft });
  }

  const result = await prisma.$transaction(async (tx) => {
    if (!(await otpModel.consume(tx, challenge.id))) throw new AppError("OTP_INVALID", "Request a new code to continue");
    const user = await userModel.upsertByPhone(tx, phone);
    const token = randomToken(32);
    const expiresAt = new Date(now.getTime() + env().SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
    await sessionModel.create(tx, { userId: user.id, tokenHash: sha256(token), expiresAt });
    return { user, token, expiresAt };
  });
  logger.info("login", { userId: result.user.id, phone: maskPhone(phone) });
  return result;
}

function tokenFrom(req: Request): string | undefined {
  const auth = req.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) return auth.slice(7).trim() || undefined;
  return readCookie(req, SESSION_COOKIE);
}

export async function currentUser(req: Request): Promise<User | null> {
  const token = tokenFrom(req);
  if (!token || token.length > 200) return null;
  const session = await sessionModel.findActive(prisma, sha256(token));
  return session?.user ?? null;
}

export async function requireUser(req: Request): Promise<User> {
  const user = await currentUser(req);
  if (!user) throw unauthorized();
  return user;
}

export async function logout(req: Request): Promise<void> {
  const token = tokenFrom(req);
  if (token) await sessionModel.revoke(prisma, sha256(token));
}

export async function updateProfile(userId: string, data: { name?: string | null; email?: string | null }) {
  return userModel.update(prisma, userId, data);
}

/** Constant-time admin key check for /api/admin/*. */
export function requireAdmin(req: Request): void {
  const given = req.headers.get("x-admin-key") ?? "";
  if (!given || !safeEqualHex(sha256(given), sha256(env().ADMIN_API_KEY))) {
    throw new AppError("FORBIDDEN", "Admin key required");
  }
}
