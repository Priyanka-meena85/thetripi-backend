/** Calendar-date helpers. Departure dates are plain dates in IST, stored as UTC-midnight DATE values. */

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(s: string): boolean {
  if (!ISO_DATE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** "2027-01-07" -> Date at 2027-01-07T00:00:00Z (how Postgres DATE round-trips through Prisma). */
export function dateFromIso(s: string): Date {
  if (!isIsoDate(s)) throw new Error(`Not an ISO date: ${s}`);
  return new Date(`${s}T00:00:00Z`);
}

export function isoFromDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Today's calendar date in India, as a UTC-midnight Date. */
export function todayIst(now = new Date()): Date {
  return dateFromIso(new Date(now.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10));
}

export function addDays(d: Date, days: number): Date {
  return new Date(d.getTime() + days * 24 * 60 * 60 * 1000);
}
