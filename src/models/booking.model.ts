import type { Prisma } from "@/generated/prisma/client";
import type { DbClient } from "./types";

const withDeparture = { departure: { include: { package: true } } } as const;

export type BookingWithDeparture = Prisma.BookingGetPayload<{ include: typeof withDeparture }>;

export const bookingModel = {
  create: (db: DbClient, data: Prisma.BookingUncheckedCreateInput) => db.booking.create({ data, include: withDeparture }),

  findByRef: (db: DbClient, ref: string) => db.booking.findUnique({ where: { ref }, include: withDeparture }),

  findById: (db: DbClient, id: string) => db.booking.findUnique({ where: { id }, include: withDeparture }),

  listByUser: (db: DbClient, userId: string) =>
    db.booking.findMany({ where: { userId }, include: withDeparture, orderBy: { createdAt: "desc" }, take: 100 }),

  listAll: (db: DbClient, q: { status?: Prisma.BookingWhereInput["status"]; departureId?: string | undefined }) =>
    db.booking.findMany({
      where: { status: q.status, departureId: q.departureId },
      include: { ...withDeparture, user: true },
      orderBy: { createdAt: "desc" },
      take: 500,
    }),

  findExpiredHolds: (db: DbClient, now: Date) =>
    db.booking.findMany({
      where: { status: "PENDING_PAYMENT", holdExpiresAt: { lt: now } },
      select: { id: true },
      take: 200,
    }),

  /** Conditional status transition; returns true only if this call performed it. */
  async transition(
    db: DbClient,
    id: string,
    from: Prisma.BookingWhereInput["status"],
    data: Prisma.BookingUpdateManyMutationInput,
  ): Promise<boolean> {
    const r = await db.booking.updateMany({ where: { id, status: from }, data });
    return r.count === 1;
  },
};
