import type { Departure, Enquiry, ItineraryDay, Package, User } from "@/generated/prisma/client";
import { isoFromDate } from "@/lib/dates";
import type { BookingWithDeparture } from "@/models/booking.model";
import { seatsLeft } from "@/services/booking.service";

/**
 * Views: the only shapes the API returns. Prices are exposed in paise (integer, authoritative)
 * and rupees (display convenience). DB-internal fields never leave this file.
 */

const inr = (paise: number) => Math.round(paise) / 100;

export function userView(u: User) {
  return { id: u.id, phone: u.phone, name: u.name, email: u.email, createdAt: u.createdAt.toISOString() };
}
export type UserView = ReturnType<typeof userView>;

export function departureView(d: Departure & { package: Package }) {
  const pricePaise = d.pricePaise ?? d.package.basePricePaise;
  const left = seatsLeft(d);
  return {
    id: d.id,
    packageSlug: d.package.slug,
    title: d.package.title,
    destination: d.package.destination,
    departureCity: d.package.departureCity,
    startDate: isoFromDate(d.startDate),
    endDate: isoFromDate(d.endDate),
    nights: d.package.nights,
    days: d.package.days,
    pricePaise,
    priceInr: inr(pricePaise),
    capacity: d.capacity,
    seatsLeft: left,
    status: d.status === "OPEN" && left === 0 ? ("SOLD_OUT" as const) : d.status,
    image: d.package.heroImage,
  };
}
export type DepartureView = ReturnType<typeof departureView>;

export function packageSummaryView(p: Package, departures: (Departure & { package: Package })[]) {
  const upcoming = departures.map(departureView);
  return {
    slug: p.slug,
    title: p.title,
    state: p.state,
    destination: p.destination,
    region: p.region,
    departureCity: p.departureCity,
    nights: p.nights,
    days: p.days,
    pricePaise: p.basePricePaise,
    priceInr: inr(p.basePricePaise),
    oldPriceInr: p.oldPricePaise === null ? null : inr(p.oldPricePaise),
    categories: p.categories,
    badge: p.badge,
    summary: p.summary,
    image: p.heroImage,
    nextDeparture: upcoming.find((d) => d.status === "OPEN") ?? null,
    upcomingDepartureCount: upcoming.length,
  };
}
export type PackageSummaryView = ReturnType<typeof packageSummaryView>;

export function packageDetailView(p: Package & { itinerary: ItineraryDay[] }, departures: (Departure & { package: Package })[]) {
  return {
    ...packageSummaryView(p, departures),
    highlights: p.highlights,
    inclusions: p.inclusions,
    exclusions: p.exclusions,
    gallery: p.gallery,
    itinerary: p.itinerary.map((d) => ({ day: d.day, title: d.title, description: d.description })),
    departures: departures.map(departureView),
  };
}
export type PackageDetailView = ReturnType<typeof packageDetailView>;

export function bookingView(b: BookingWithDeparture) {
  return {
    ref: b.ref,
    status: b.status,
    travellers: b.travellers,
    unitPricePaise: b.unitPricePaise,
    amountPaise: b.amountPaise,
    amountInr: inr(b.amountPaise),
    currency: b.currency,
    holdExpiresAt: b.status === "PENDING_PAYMENT" ? b.holdExpiresAt.toISOString() : null,
    contactName: b.contactName,
    contactEmail: b.contactEmail,
    confirmedAt: b.confirmedAt?.toISOString() ?? null,
    createdAt: b.createdAt.toISOString(),
    departure: departureView(b.departure),
  };
}
export type BookingView = ReturnType<typeof bookingView>;

export function adminBookingView(b: BookingWithDeparture & { user: User }) {
  return { ...bookingView(b), id: b.id, userPhone: b.user.phone, travellerDetails: b.travellerDetails, notes: b.notes };
}

export function enquiryView(e: Enquiry) {
  return { id: e.id, name: e.name, phone: e.phone, email: e.email, message: e.message, context: e.context, createdAt: e.createdAt.toISOString() };
}
