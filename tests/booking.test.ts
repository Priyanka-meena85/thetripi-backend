import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { cancelPendingBooking, createBooking, sweepExpiredHolds } from "@/services/booking.service";
import { completeMockPayment, startCheckout } from "@/services/payment.service";
import { makeDeparture, makeUser, resetDb } from "./helpers";

const code = (e: unknown) => (e instanceof AppError ? e.code : String(e));
const input = (departureId: string, travellers = 1) => ({ departureId, travellers, contactName: "Test User" });
const dep = (id: string) => prisma.departure.findUniqueOrThrow({ where: { id } });

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe("seat holds", () => {
  it("never oversells under concurrent booking", async () => {
    const d = await makeDeparture({ capacity: 5 });
    const users = await Promise.all(Array.from({ length: 12 }, () => makeUser()));
    const results = await Promise.allSettled(users.map((u) => createBooking(u, input(d.id, 1))));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(5);
    expect(results.filter((r) => r.status === "rejected" && code(r.reason) === "SOLD_OUT")).toHaveLength(7);
    const fresh = await dep(d.id);
    expect([fresh.seatsHeld, fresh.seatsBooked]).toEqual([5, 0]);
  });

  it("prices server-side from the departure override", async () => {
    const d = await makeDeparture({ pricePaise: 1_234_500 });
    const b = await createBooking(await makeUser(), input(d.id, 3));
    expect(b.amountPaise).toBe(3 * 1_234_500);
  });

  it("rejects departures that start today or earlier", async () => {
    const d = await makeDeparture({ daysFromNow: 0 });
    await expect(createBooking(await makeUser(), input(d.id))).rejects.toSatisfy((e) => code(e) === "DEPARTURE_UNAVAILABLE");
  });

  it("blocks a second pending booking on the same departure", async () => {
    const d = await makeDeparture();
    const u = await makeUser();
    await createBooking(u, input(d.id));
    await expect(createBooking(u, input(d.id))).rejects.toSatisfy((e) => code(e) === "CONFLICT");
  });

  it("expired holds and cancellations release seats", async () => {
    const d = await makeDeparture({ capacity: 4 });
    const a = await createBooking(await makeUser(), input(d.id, 2));
    const u = await makeUser();
    await createBooking(u, input(d.id, 2));
    await expect(createBooking(await makeUser(), input(d.id, 1))).rejects.toSatisfy((e) => code(e) === "SOLD_OUT");

    expect(await sweepExpiredHolds(new Date(Date.now() + 31 * 60 * 1000))).toBe(2);
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: a.id } })).status).toBe("EXPIRED");
    expect((await dep(d.id)).seatsHeld).toBe(0);

    const c = await createBooking(u, input(d.id, 1));
    await cancelPendingBooking(u.id, c.ref);
    expect((await dep(d.id)).seatsHeld).toBe(0);
  });
});

describe("payment confirmation", () => {
  it("confirms once, converts held seats to booked, and is idempotent", async () => {
    const d = await makeDeparture({ capacity: 3 });
    const user = await makeUser();
    const b = await createBooking(user, input(d.id, 2));
    const { url } = await startCheckout(user, b.ref);
    const ref = new URL(url).searchParams.get("ref")!;

    expect(await completeMockPayment(ref)).toContain(`/booking/${b.ref}?payment=success`);
    await completeMockPayment(ref); // duplicate event

    const fresh = await dep(d.id);
    expect([fresh.seatsBooked, fresh.seatsHeld]).toEqual([2, 0]);
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: b.id } })).status).toBe("CONFIRMED");
    await expect(startCheckout(user, b.ref)).rejects.toSatisfy((e) => code(e) === "BOOKING_NOT_PAYABLE");
  });

  it("a late payment after expiry books directly when seats remain", async () => {
    const d = await makeDeparture({ capacity: 2 });
    const user = await makeUser();
    const b = await createBooking(user, input(d.id, 1));
    const { url } = await startCheckout(user, b.ref);
    await sweepExpiredHolds(new Date(Date.now() + 31 * 60 * 1000));
    await completeMockPayment(new URL(url).searchParams.get("ref")!);
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: b.id } })).status).toBe("CONFIRMED");
    const fresh = await dep(d.id);
    expect([fresh.seatsBooked, fresh.seatsHeld]).toEqual([1, 0]);
  });
});
