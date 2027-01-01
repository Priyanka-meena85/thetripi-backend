import type { DbClient } from "./types";

export const otpModel = {
  create: (db: DbClient, data: { phone: string; codeHash: string; expiresAt: Date; ip: string }) =>
    db.otpChallenge.create({ data }),

  latest: (db: DbClient, phone: string) =>
    db.otpChallenge.findFirst({ where: { phone }, orderBy: { createdAt: "desc" } }),

  countSince: (db: DbClient, phone: string, since: Date) =>
    db.otpChallenge.count({ where: { phone, createdAt: { gte: since } } }),

  /** Atomically bumps the attempt counter only while under the cap; returns false if exhausted. */
  async registerAttempt(db: DbClient, id: string, maxAttempts: number): Promise<boolean> {
    const r = await db.otpChallenge.updateMany({
      where: { id, consumedAt: null, attempts: { lt: maxAttempts } },
      data: { attempts: { increment: 1 } },
    });
    return r.count === 1;
  },

  /** Marks consumed exactly once; returns false if another request consumed it first. */
  async consume(db: DbClient, id: string): Promise<boolean> {
    const r = await db.otpChallenge.updateMany({ where: { id, consumedAt: null }, data: { consumedAt: new Date() } });
    return r.count === 1;
  },

  invalidateOpen: (db: DbClient, phone: string) =>
    db.otpChallenge.updateMany({ where: { phone, consumedAt: null }, data: { consumedAt: new Date() } }),

  purgeOlderThan: (db: DbClient, before: Date) => db.otpChallenge.deleteMany({ where: { createdAt: { lt: before } } }),
};
