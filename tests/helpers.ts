import { prisma } from "@/lib/db";
import { addDays, todayIst } from "@/lib/dates";

let n = 0;
/** Valid Indian mobile numbers, unique per call. */
export const uniquePhone = () => `+919${String(Date.now() % 1e5).padStart(5, "0")}${String(n++ % 10000).padStart(4, "0")}`;
export const uniqueIp = () => `10.${n % 250}.${Math.floor(Math.random() * 250)}.${n++ % 250}`;

export async function resetDb() {
  if (!process.env.DATABASE_URL?.includes("_test")) throw new Error("resetDb only runs against the test database");
  await prisma.$executeRawUnsafe(
    `TRUNCATE "WebhookEvent","Payment","Booking","Departure","ItineraryDay","Package","Session","OtpChallenge","User","Enquiry" CASCADE`,
  );
}

export async function makeDeparture(opts: { capacity?: number; daysFromNow?: number; pricePaise?: number } = {}) {
  const pkg = await prisma.package.create({
    data: {
      slug: `test-pkg-${n++}-${Date.now()}`,
      title: "Test Trip",
      state: "rajasthan",
      destination: "Rajasthan",
      departureCity: "Jaipur",
      nights: 3,
      days: 4,
      basePricePaise: 1_000_000,
      summary: "s",
      heroImage: "https://example.com/x.jpg",
      status: "PUBLISHED",
    },
  });
  const start = addDays(todayIst(), opts.daysFromNow ?? 10);
  return prisma.departure.create({
    data: { packageId: pkg.id, startDate: start, endDate: addDays(start, 3), capacity: opts.capacity ?? 10, pricePaise: opts.pricePaise ?? null },
    include: { package: true },
  });
}

export const makeUser = (phone = uniquePhone()) => prisma.user.create({ data: { phone } });
