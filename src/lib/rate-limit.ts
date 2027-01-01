import { AppError } from "./errors";

type Bucket = { count: number; resetAt: number };

/**
 * Fixed-window in-memory limiter. Fine for a single VPS process; swap for Redis/Postgres
 * if the API is ever scaled horizontally. DB-backed limits (OTP per phone) live in services.
 */
export class RateLimiter {
  private readonly buckets = new Map<string, Bucket>();
  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  /** Throws RATE_LIMITED when the key has exceeded its budget. */
  consume(key: string, now = Date.now()): void {
    const b = this.buckets.get(key);
    if (!b || b.resetAt <= now) {
      this.buckets.set(key, { count: 1, resetAt: now + this.windowMs });
      this.sweep(now);
      return;
    }
    b.count += 1;
    if (b.count > this.limit) {
      const retry = Math.ceil((b.resetAt - now) / 1000);
      throw new AppError("RATE_LIMITED", "Too many requests, please try again later", { retryAfterSeconds: retry }, {
        "Retry-After": String(retry),
      });
    }
  }

  private sweep(now: number): void {
    if (this.buckets.size < 10_000) return;
    for (const [k, b] of this.buckets) if (b.resetAt <= now) this.buckets.delete(k);
  }
}

export const limiters = {
  otpSendPerIp: new RateLimiter(10, 60 * 60 * 1000),
  otpVerifyPerIp: new RateLimiter(30, 15 * 60 * 1000),
  enquiryPerIp: new RateLimiter(10, 60 * 60 * 1000),
  bookingPerUser: new RateLimiter(20, 60 * 60 * 1000),
};
