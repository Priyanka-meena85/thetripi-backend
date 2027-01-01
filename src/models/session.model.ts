import type { DbClient } from "./types";

export const sessionModel = {
  create: (db: DbClient, data: { userId: string; tokenHash: string; expiresAt: Date }) => db.session.create({ data }),

  findActive: (db: DbClient, tokenHash: string, now = new Date()) =>
    db.session.findFirst({
      where: { tokenHash, revokedAt: null, expiresAt: { gt: now } },
      include: { user: true },
    }),

  revoke: (db: DbClient, tokenHash: string) =>
    db.session.updateMany({ where: { tokenHash, revokedAt: null }, data: { revokedAt: new Date() } }),
};
