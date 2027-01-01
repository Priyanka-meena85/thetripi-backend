import type { Prisma, User } from "@/generated/prisma/client";
import { bookingRef } from "@/lib/crypto";
import { todayIst } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { AppError, notFound } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { limiters } from "@/lib/rate-limit";
import { bookingModel, type BookingWithDeparture } from "@/models/booking.model";
import { departureModel } from "@/models/departure.model";
import type { DbClient } from "@/models/types";

export type CreateBookingInput = {
  departureId: string;
  travellers: number;
  contactName: string;
  contactEmail?: string | undefined;
  travellerDetails?: Prisma.InputJsonValue | undefined;
  notes?: string | undefined;
};

export const seatsLeft = (d: { capacity: number; seatsBooked: number; seatsHeld: number }) =>
  Math.max(d.capacity - d.seatsBooked - d.seatsHeld, 0);

function isUniqueViolation(err: unknown): boolean {
  return typeof err === "object" && err !== null && "code" in err && (err as { code: unknown }).code === "P2002";
}

export async function createBooking(user: User, input: CreateBookingInput, now = new Date()): Promise<BookingWithDeparture> {
  limiters.bookingPerUser.consume(`booking:${user.id}`);
  await sweepExpiredHolds(now);

  const departure = await departureModel.findWithPackage(prisma, input.departureId);
  if (!departure || departure.package.status !== "PUBLISHED") throw notFound("Departure");

  const existing = await prisma.booking.findFirst({
    where: { userId: user.id, departureId: departure.id, status: "PENDING_PAYMENT" },
    select: { ref: true },
  });
  if (existing) {
    throw new AppError("CONFLICT", "You already have a booking awaiting payment for this departure", {
      bookingRef: existing.ref,
    });
  }

  const unitPricePaise = departure.pricePaise ?? departure.package.basePricePaise;
  const holdExpiresAt = new Date(now.getTime() + env().BOOKING_HOLD_MINUTES * 60 * 1000);
  const today = todayIst(now);

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await prisma.$transaction(async (tx) => {
        const held = await departureModel.tryHold(tx, departure.id, input.travellers, today);
        if (!held) {
          const fresh = await departureModel.findWithPackage(tx, departure.id);
          if (!fresh || fresh.status !== "OPEN" || fresh.startDate <= today) {
            throw new AppError("DEPARTURE_UNAVAILABLE", "This departure is no longer open for booking");
          }
          throw new AppError("SOLD_OUT", "Not enough seats left on this departure", { seatsLeft: seatsLeft(fresh) });
        }
        return bookingModel.create(tx, {
          ref: bookingRef(),
          userId: user.id,
          departureId: departure.id,
          travellers: input.travellers,
          unitPricePaise,
          amountPaise: unitPricePaise * input.travellers,
          currency: env().PAYMENT_CURRENCY,
          holdExpiresAt,
          contactName: input.contactName,
          contactEmail: input.contactEmail ?? null,
          travellerDetails: input.travellerDetails,
          notes: input.notes ?? null,
        });
      });
    } catch (err) {
      if (isUniqueViolation(err) && attempt < 2) continue; // booking ref collision: retry
      throw err;
    }
  }
  throw new AppError("INTERNAL", "Could not create booking");
}

export const listMyBookings = (userId: string) => bookingModel.listByUser(prisma, userId);

export async function getMyBooking(userId: string, ref: string): Promise<BookingWithDeparture> {
  const b = await bookingModel.findByRef(prisma, ref);
  if (!b || b.userId !== userId) throw notFound("Booking");
  return b;
}

export async function cancelPendingBooking(userId: string, ref: string): Promise<BookingWithDeparture> {
  const b = await getMyBooking(userId, ref);
  if (b.status !== "PENDING_PAYMENT") {
    throw new AppError("CONFLICT", "Only unpaid bookings can be cancelled here. Contact support for paid bookings.");
  }
  await prisma.$transaction(async (tx) => {
    if (await bookingModel.transition(tx, b.id, "PENDING_PAYMENT", { status: "CANCELLED" })) {
      await departureModel.releaseHold(tx, b.departureId, b.travellers);
    }
  });
  return (await bookingModel.findByRef(prisma, ref))!;
}

/** Releases seats held by bookings whose payment window has passed. Safe to run concurrently. */
export async function sweepExpiredHolds(now = new Date()): Promise<number> {
  const due = await bookingModel.findExpiredHolds(prisma, now);
  let expired = 0;
  for (const { id } of due) {
    await prisma.$transaction(async (tx) => {
      const b = await tx.booking.findUnique({ where: { id }, select: { departureId: true, travellers: true } });
      if (!b) return;
      if (await bookingModel.transition(tx, id, "PENDING_PAYMENT", { status: "EXPIRED" })) {
        await departureModel.releaseHold(tx, b.departureId, b.travellers);
        expired++;
      }
    });
  }
  if (expired) logger.info("holds_expired", { count: expired });
  return expired;
}

let lastSweep = 0;
/** Read paths call this; it runs a sweep at most every 30 s per process. */
export async function sweepExpiredHoldsThrottled(): Promise<void> {
  const now = Date.now();
  if (now - lastSweep < 30_000) return;
  lastSweep = now;
  await sweepExpiredHolds(new Date(now));
}

export type ConfirmResult = "confirmed" | "already_confirmed" | "paid_no_seats" | "amount_mismatch";

/**
 * Marks a booking paid. Idempotent. Must run inside the caller's transaction so the webhook event record
 * and the seat update commit together.
 */
export async function confirmPaidBooking(tx: DbClient, bookingId: string, paidPaise: number | null): Promise<ConfirmResult> {
  const b = await tx.booking.findUnique({ where: { id: bookingId } });
  if (!b) throw notFound("Booking");
  if (b.status === "CONFIRMED") return "already_confirmed";
  if (paidPaise !== null && paidPaise < b.amountPaise) {
    logger.error("payment_amount_mismatch", { bookingId, expected: b.amountPaise, paid: paidPaise });
    return "amount_mismatch";
  }

  if (b.status === "PENDING_PAYMENT") {
    if (await bookingModel.transition(tx, b.id, "PENDING_PAYMENT", { status: "CONFIRMED", confirmedAt: new Date() })) {
      await departureModel.convertHold(tx, b.departureId, b.travellers);
      return "confirmed";
    }
    return confirmPaidBooking(tx, bookingId, paidPaise); // raced with the sweeper; re-evaluate
  }

  // EXPIRED or CANCELLED but money arrived: book directly if seats are still free.
  if (await departureModel.tryBookDirect(tx, b.departureId, b.travellers)) {
    await bookingModel.transition(tx, b.id, b.status, { status: "CONFIRMED", confirmedAt: new Date() });
    logger.warn("late_payment_confirmed", { bookingId });
    return "confirmed";
  }
  logger.error("paid_but_no_seats_manual_refund_required", { bookingId, ref: b.ref });
  return "paid_no_seats";
}
