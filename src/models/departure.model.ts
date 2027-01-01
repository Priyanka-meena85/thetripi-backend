import type { DbClient } from "./types";

export const departureModel = {
  /** Departures of published packages in [from, to], optionally for one package. */
  listBetween: (db: DbClient, q: { from: Date; to: Date; packageSlug?: string | undefined; includeClosed?: boolean }) =>
    db.departure.findMany({
      where: {
        startDate: { gte: q.from, lte: q.to },
        status: q.includeClosed ? undefined : "OPEN",
        package: { status: "PUBLISHED", slug: q.packageSlug },
      },
      include: { package: true },
      orderBy: [{ startDate: "asc" }, { package: { title: "asc" } }],
    }),

  findWithPackage: (db: DbClient, id: string) => db.departure.findUnique({ where: { id }, include: { package: true } }),

  /**
   * Atomically reserves `n` seats as a hold. Succeeds only if the departure is OPEN, in the future,
   * and has room: seatsBooked + seatsHeld + n <= capacity. Returns true when the hold was placed.
   */
  async tryHold(db: DbClient, id: string, n: number, today: Date): Promise<boolean> {
    const count = await db.$executeRaw`
      UPDATE "Departure"
      SET "seatsHeld" = "seatsHeld" + ${n}, "updatedAt" = now()
      WHERE id = ${id}
        AND status = 'OPEN'
        AND "startDate" > ${today}
        AND "seatsBooked" + "seatsHeld" + ${n} <= capacity`;
    return count === 1;
  },

  /** Releases a hold (never below zero). */
  releaseHold: (db: DbClient, id: string, n: number) =>
    db.$executeRaw`
      UPDATE "Departure" SET "seatsHeld" = GREATEST("seatsHeld" - ${n}, 0), "updatedAt" = now()
      WHERE id = ${id}`,

  /** Converts a held reservation into booked seats. */
  convertHold: (db: DbClient, id: string, n: number) =>
    db.$executeRaw`
      UPDATE "Departure"
      SET "seatsHeld" = GREATEST("seatsHeld" - ${n}, 0), "seatsBooked" = "seatsBooked" + ${n}, "updatedAt" = now()
      WHERE id = ${id}`,

  /** For a payment that lands after its hold expired: book directly if seats are still free. */
  async tryBookDirect(db: DbClient, id: string, n: number): Promise<boolean> {
    const count = await db.$executeRaw`
      UPDATE "Departure" SET "seatsBooked" = "seatsBooked" + ${n}, "updatedAt" = now()
      WHERE id = ${id} AND status <> 'CANCELLED' AND "seatsBooked" + "seatsHeld" + ${n} <= capacity`;
    return count === 1;
  },
};
