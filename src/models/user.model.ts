import type { DbClient } from "./types";

export const userModel = {
  findById: (db: DbClient, id: string) => db.user.findUnique({ where: { id } }),
  upsertByPhone: (db: DbClient, phone: string) =>
    db.user.upsert({ where: { phone }, create: { phone }, update: {} }),
  update: (db: DbClient, id: string, data: { name?: string | null; email?: string | null }) =>
    db.user.update({ where: { id }, data }),
};
