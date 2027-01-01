import { addDays, todayIst } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { AppError, notFound } from "@/lib/errors";
import { departureModel } from "@/models/departure.model";
import { packageModel } from "@/models/package.model";
import { sweepExpiredHoldsThrottled } from "./booking.service";

const MAX_RANGE_DAYS = 366;

export async function listPackages(filter: { state?: string | undefined; region?: string | undefined }) {
  const packages = await packageModel.listPublished(prisma, filter);
  const today = todayIst();
  const departures = await departureModel.listBetween(prisma, { from: addDays(today, 1), to: addDays(today, 365) });
  return packages.map((p) => ({ pkg: p, departures: departures.filter((d) => d.packageId === p.id) }));
}

export async function getPackage(slug: string) {
  await sweepExpiredHoldsThrottled();
  const pkg = await packageModel.findPublishedBySlug(prisma, slug);
  if (!pkg) throw notFound("Package");
  const today = todayIst();
  const departures = await departureModel.listBetween(prisma, {
    from: addDays(today, 1),
    to: addDays(today, 365),
    packageSlug: slug,
  });
  return { pkg, departures };
}

/** Calendar feed. Only predefined departures are returned; dates are never free-form. */
export async function listDepartures(q: { from?: Date | undefined; to?: Date | undefined; packageSlug?: string | undefined }) {
  await sweepExpiredHoldsThrottled();
  const tomorrow = addDays(todayIst(), 1);
  const from = q.from && q.from > tomorrow ? q.from : tomorrow;
  const to = q.to ?? addDays(from, 180);
  if (to < from) throw new AppError("BAD_REQUEST", "`to` must be on or after `from`");
  if ((to.getTime() - from.getTime()) / 86_400_000 > MAX_RANGE_DAYS) {
    throw new AppError("BAD_REQUEST", `Date range may not exceed ${MAX_RANGE_DAYS} days`);
  }
  return departureModel.listBetween(prisma, { from, to, packageSlug: q.packageSlug });
}
