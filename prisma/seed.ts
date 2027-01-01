/**
 * Seeds the launch catalogue: 2 Rajasthan + 2 Himachal packages, each with fixed departures
 * on the 7th, 14th and 21st of the next three months. Idempotent: re-running updates content
 * but never touches seat counts of existing departures.
 *
 *   npm run db:seed
 */
import "dotenv/config";
import { prisma } from "../src/lib/db";
import { addDays, todayIst } from "../src/lib/dates";
import { seedPackages } from "./seed-data/packages";

const DEPARTURE_DAYS = [7, 14, 21];
const MONTHS_AHEAD = 3;

function departureDates(from: Date): Date[] {
  const out: Date[] = [];
  for (let m = 0; m < MONTHS_AHEAD; m++) {
    const y = from.getUTCFullYear();
    const month = from.getUTCMonth() + m;
    for (const day of DEPARTURE_DAYS) {
      const d = new Date(Date.UTC(y, month, day));
      if (d > from) out.push(d);
    }
  }
  return out;
}

async function main() {
  const today = todayIst();
  const dates = departureDates(today);

  for (const p of seedPackages) {
    if (p.itinerary.length !== p.days) throw new Error(`${p.slug}: itinerary has ${p.itinerary.length} days, expected ${p.days}`);
    const data = {
      title: p.title,
      state: p.state,
      destination: p.destination,
      region: p.region,
      departureCity: p.departureCity,
      nights: p.nights,
      days: p.days,
      basePricePaise: p.basePriceInr * 100,
      oldPricePaise: p.oldPriceInr ? p.oldPriceInr * 100 : null,
      categories: p.categories,
      badge: p.badge ?? null,
      summary: p.summary,
      highlights: p.highlights,
      inclusions: p.inclusions,
      exclusions: p.exclusions,
      heroImage: p.heroImage,
      gallery: p.gallery,
      status: "PUBLISHED" as const,
    };
    const pkg = await prisma.package.upsert({ where: { slug: p.slug }, create: { slug: p.slug, ...data }, update: data });

    await prisma.itineraryDay.deleteMany({ where: { packageId: pkg.id } });
    await prisma.itineraryDay.createMany({
      data: p.itinerary.map((d) => ({ packageId: pkg.id, day: d.day, title: d.title, description: d.description })),
    });

    const r = await prisma.departure.createMany({
      data: dates.map((startDate) => ({
        packageId: pkg.id,
        startDate,
        endDate: addDays(startDate, p.nights),
        capacity: p.capacity,
      })),
      skipDuplicates: true,
    });
    console.log(`${p.slug}: ${p.itinerary.length} days, ${r.count} new departures`);
  }
  console.log(`Departure dates: ${dates.map((d) => d.toISOString().slice(0, 10)).join(", ")}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (err) => {
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });

