import { z } from "zod";
import {
  AdminBookingsQuery,
  AdminCreateDeparturesBody,
  AdminPackageStatusBody,
  AdminUpdateDepartureBody,
} from "@/contracts/requests";
import { json, readJson, readQuery, validate } from "@/lib/http";
import * as admin from "@/services/admin.service";
import { requireAdmin } from "@/services/auth.service";
import { sweepExpiredHolds } from "@/services/booking.service";
import { listEnquiries } from "@/services/enquiry.service";
import { adminBookingView, departureView, enquiryView } from "@/views/serializers";

export async function createDepartures(req: Request) {
  requireAdmin(req);
  const body = await readJson(req, AdminCreateDeparturesBody);
  return json(await admin.createDepartures(body), { status: 201 });
}

export async function updateDeparture(req: Request, id: string) {
  requireAdmin(req);
  const body = await readJson(req, AdminUpdateDepartureBody);
  const d = await admin.updateDeparture(validate(z.string().min(1).max(64), id), body);
  return json({ departure: departureView(d) });
}

export async function listBookings(req: Request) {
  requireAdmin(req);
  const q = readQuery(req, AdminBookingsQuery);
  const rows = await admin.listBookings(q);
  return json({ bookings: rows.map(adminBookingView) });
}

export async function enquiries(req: Request) {
  requireAdmin(req);
  const rows = await listEnquiries();
  return json({ enquiries: rows.map(enquiryView) });
}

export async function setPackageStatus(req: Request, slug: string) {
  requireAdmin(req);
  const { status } = await readJson(req, AdminPackageStatusBody);
  const p = await admin.setPackageStatus(slug, status);
  return json({ slug: p.slug, status: p.status });
}

export async function sweep(req: Request) {
  requireAdmin(req);
  return json({ expired: await sweepExpiredHolds() });
}
