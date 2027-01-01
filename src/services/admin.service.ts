import type { BookingStatus, DepartureStatus } from "@/generated/prisma/client";
import { addDays } from "@/lib/dates";
import { prisma } from "@/lib/db";
import { AppError, notFound } from "@/lib/errors";
import { bookingModel } from "@/models/booking.model";
import { packageModel } from "@/models/package.model";

export async function createDepartures(input: {
  packageSlug: string;
  dates: Date[];
  capacity: number;
  pricePaise?: number | undefined;
}) {
  const pkg = await packageModel.findBySlug(prisma, input.packageSlug);
  if (!pkg) throw notFound("Package");
  const r = await prisma.departure.createMany({
    data: input.dates.map((startDate) => ({
      packageId: pkg.id,
      startDate,
      endDate: addDays(startDate, pkg.nights),
      capacity: input.capacity,
      pricePaise: input.pricePaise ?? null,
    })),
    skipDuplicates: true,
  });
  return { created: r.count, skippedExisting: input.dates.length - r.count };
}

export async function updateDeparture(
  id: string,
  patch: { capacity?: number | undefined; status?: DepartureStatus | undefined; pricePaise?: number | null | undefined },
) {
  const d = await prisma.departure.findUnique({ where: { id } });
  if (!d) throw notFound("Departure");
  if (patch.capacity !== undefined && patch.capacity < d.seatsBooked + d.seatsHeld) {
    throw new AppError("CONFLICT", `Capacity cannot go below ${d.seatsBooked + d.seatsHeld} (booked + held seats)`);
  }
  return prisma.departure.update({ where: { id }, data: patch, include: { package: true } });
}

export const listBookings = (q: { status?: BookingStatus | undefined; departureId?: string | undefined }) =>
  bookingModel.listAll(prisma, q);

export const setPackageStatus = async (slug: string, status: "DRAFT" | "PUBLISHED" | "ARCHIVED") => {
  const pkg = await packageModel.findBySlug(prisma, slug);
  if (!pkg) throw notFound("Package");
  return prisma.package.update({ where: { slug }, data: { status } });
};
