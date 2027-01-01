import type { Prisma } from "@/generated/prisma/client";
import type { DbClient } from "./types";

export const paymentModel = {
  create: (db: DbClient, data: Prisma.PaymentUncheckedCreateInput) => db.payment.create({ data }),
  findByProviderRef: (db: DbClient, providerRef: string) => db.payment.findUnique({ where: { providerRef } }),
  findOpenForBooking: (db: DbClient, bookingId: string) =>
    db.payment.findFirst({ where: { bookingId, status: "CREATED" }, orderBy: { createdAt: "desc" } }),
  update: (db: DbClient, id: string, data: Prisma.PaymentUpdateInput) => db.payment.update({ where: { id }, data }),
};

export const webhookEventModel = {
  /** Records a provider event id; returns false if it was already processed. */
  async recordOnce(db: DbClient, id: string, provider: string, type: string): Promise<boolean> {
    const r = await db.webhookEvent.createMany({ data: [{ id, provider, type }], skipDuplicates: true });
    return r.count === 1;
  },
};
