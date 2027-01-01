import { BookingRefParam, CreateBookingBody } from "@/contracts/requests";
import { json, readJson, validate } from "@/lib/http";
import { requireUser } from "@/services/auth.service";
import * as bookings from "@/services/booking.service";
import * as payments from "@/services/payment.service";
import { bookingView } from "@/views/serializers";

export async function create(req: Request) {
  const user = await requireUser(req);
  const body = await readJson(req, CreateBookingBody);
  const booking = await bookings.createBooking(user, body);
  return json({ booking: bookingView(booking) }, { status: 201 });
}

export async function listMine(req: Request) {
  const user = await requireUser(req);
  const rows = await bookings.listMyBookings(user.id);
  return json({ bookings: rows.map(bookingView) });
}

export async function getMine(req: Request, ref: string) {
  const user = await requireUser(req);
  const b = await bookings.getMyBooking(user.id, validate(BookingRefParam, ref));
  return json({ booking: bookingView(b) });
}

export async function cancel(req: Request, ref: string) {
  const user = await requireUser(req);
  const b = await bookings.cancelPendingBooking(user.id, validate(BookingRefParam, ref));
  return json({ booking: bookingView(b) });
}

export async function checkout(req: Request, ref: string) {
  const user = await requireUser(req);
  const result = await payments.startCheckout(user, validate(BookingRefParam, ref));
  return json({ checkoutUrl: result.url, provider: result.provider });
}
