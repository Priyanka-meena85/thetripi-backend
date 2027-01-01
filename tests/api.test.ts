import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { POST as sendRoute } from "@/app/api/auth/otp/send/route";
import { POST as verifyRoute } from "@/app/api/auth/otp/verify/route";
import { GET as meRoute } from "@/app/api/auth/me/route";
import { GET as departuresRoute } from "@/app/api/departures/route";
import { POST as bookingsRoute } from "@/app/api/bookings/route";
import { POST as enquiryRoute } from "@/app/api/enquiries/route";
import { GET as adminBookings } from "@/app/api/admin/bookings/route";
import { prisma } from "@/lib/db";
import { setSmsProviderForTests } from "@/providers/sms";
import { makeDeparture, resetDb, uniqueIp } from "./helpers";

const outbox = new Map<string, string>();
setSmsProviderForTests({ name: "test", sendOtp: async (p, c) => void outbox.set(p, c) });

const post = (url: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`http://localhost${url}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": uniqueIp(), ...headers },
    body: JSON.stringify(body),
  });

beforeEach(resetDb);
afterAll(() => prisma.$disconnect());

describe("HTTP contract", () => {
  it("full flow: OTP -> cookie session -> calendar -> booking", async () => {
    expect((await sendRoute(post("/api/auth/otp/send", { phone: "98765 43210" }), undefined)).status).toBe(200);
    const otp = outbox.get("+919876543210")!;

    const res2 = await verifyRoute(post("/api/auth/otp/verify", { phone: "9876543210", code: otp }), undefined);
    expect(res2.status).toBe(200);
    const cookie = res2.headers.get("set-cookie")!;
    expect(cookie).toMatch(/tripi_session=.+; Path=\/; HttpOnly; SameSite=Lax/);
    const sessionCookie = cookie.split(";")[0]!;

    const me = await meRoute(new Request("http://localhost/api/auth/me", { headers: { cookie: sessionCookie } }), undefined);
    expect((await me.json()).user.phone).toBe("+919876543210");

    const d = await makeDeparture({ capacity: 8 });
    const cal = await (await departuresRoute(new Request("http://localhost/api/departures"), undefined)).json();
    expect(cal.dates).toContain(d.startDate.toISOString().slice(0, 10));
    expect(cal.departures[0].seatsLeft).toBe(8);

    const res3 = await bookingsRoute(
      post("/api/bookings", { departureId: d.id, travellers: 2, contactName: "Asha" }, { cookie: sessionCookie }),
      undefined,
    );
    expect(res3.status).toBe(201);
    const { booking } = await res3.json();
    expect(booking.ref).toMatch(/^TTP-[A-Z0-9]{6}$/);
    expect(booking.departure.seatsLeft).toBe(6);
  });

  it("returns the error envelope for bad input and missing auth", async () => {
    const bad = await sendRoute(post("/api/auth/otp/send", { phone: "123" }), undefined);
    expect(bad.status).toBe(422);
    expect((await bad.json()).error.code).toBe("VALIDATION_FAILED");
    const anon = await bookingsRoute(post("/api/bookings", { departureId: "x", travellers: 1, contactName: "A B" }), undefined);
    expect(anon.status).toBe(401);
  });

  it("stores enquiries and guards admin routes", async () => {
    expect((await enquiryRoute(post("/api/enquiries", { name: "Ravi", phone: "9123456789" }), undefined)).status).toBe(201);
    expect((await adminBookings(new Request("http://localhost/api/admin/bookings"), undefined)).status).toBe(403);
    const ok = await adminBookings(
      new Request("http://localhost/api/admin/bookings", { headers: { "x-admin-key": process.env.ADMIN_API_KEY! } }),
      undefined,
    );
    expect(ok.status).toBe(200);
  });
});
