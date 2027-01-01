import type { User } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { AppError, notFound } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { paymentModel, webhookEventModel } from "@/models/payment.model";
import { paymentProvider, type PaymentEvent } from "@/providers/payments";
import { confirmPaidBooking, getMyBooking, type ConfirmResult } from "./booking.service";

const MIN_REMAINING_HOLD_MS = 2 * 60 * 1000;

export function frontendBookingUrl(ref: string, status: "success" | "cancelled"): string {
  return `${env().FRONTEND_URL}/booking/${encodeURIComponent(ref)}?payment=${status}`;
}

/** Starts (or resumes) checkout for an unpaid booking and returns the hosted payment URL. */
export async function startCheckout(user: User, ref: string): Promise<{ url: string; provider: string }> {
  const booking = await getMyBooking(user.id, ref);
  if (booking.status !== "PENDING_PAYMENT" || booking.holdExpiresAt.getTime() - Date.now() < MIN_REMAINING_HOLD_MS) {
    throw new AppError("BOOKING_NOT_PAYABLE", "This booking can no longer be paid. Please start a new booking.");
  }
  const provider = paymentProvider();

  const open = await paymentModel.findOpenForBooking(prisma, booking.id);
  if (open?.checkoutUrl && open.provider === provider.name) return { url: open.checkoutUrl, provider: provider.name };

  const pkg = booking.departure.package;
  const session = await provider.createCheckout({
    bookingId: booking.id,
    bookingRef: booking.ref,
    description: `${pkg.title} · ${booking.departure.startDate.toISOString().slice(0, 10)}`,
    unitAmountPaise: booking.unitPricePaise,
    quantity: booking.travellers,
    currency: booking.currency,
    customerPhone: user.phone,
    customerEmail: booking.contactEmail ?? user.email,
    expiresAt: booking.holdExpiresAt,
    successUrl: frontendBookingUrl(booking.ref, "success"),
    cancelUrl: frontendBookingUrl(booking.ref, "cancelled"),
  });
  await paymentModel.create(prisma, {
    bookingId: booking.id,
    provider: provider.name,
    providerRef: session.providerRef,
    amountPaise: booking.amountPaise,
    currency: booking.currency,
    checkoutUrl: session.url,
    raw: session.raw === undefined ? undefined : (session.raw as object),
  });
  return { url: session.url, provider: provider.name };
}

async function applyEvent(event: Exclude<PaymentEvent, { kind: "ignored" }>, providerName: string) {
  return prisma.$transaction(async (tx) => {
    if (!(await webhookEventModel.recordOnce(tx, event.eventId, providerName, event.kind))) return "duplicate" as const;
    const payment = await paymentModel.findByProviderRef(tx, event.providerRef);
    if (!payment) {
      logger.warn("webhook_unknown_payment", { providerRef: event.providerRef });
      return "unknown_payment" as const;
    }
    if (event.kind === "succeeded") {
      await paymentModel.update(tx, payment.id, { status: "SUCCEEDED" });
      const r: ConfirmResult = await confirmPaidBooking(tx, payment.bookingId, event.amountPaise);
      logger.info("payment_succeeded", { bookingId: payment.bookingId, result: r });
      return r;
    }
    await paymentModel.update(tx, payment.id, { status: event.kind === "failed" ? "FAILED" : "EXPIRED" });
    return event.kind;
  });
}

export async function handleProviderWebhook(rawBody: string, signature: string | null) {
  const provider = paymentProvider();
  const event = await provider.parseWebhook(rawBody, signature);
  if (event.kind === "ignored") return { received: true, result: "ignored" };
  return { received: true, result: await applyEvent(event, provider.name) };
}

/** Mock provider only: simulates the provider redirect + webhook. Returns where to send the browser. */
export async function completeMockPayment(providerRef: string): Promise<string> {
  if (env().PAYMENT_PROVIDER !== "mock") throw notFound("Route");
  const payment = await paymentModel.findByProviderRef(prisma, providerRef);
  if (!payment || payment.provider !== "mock") throw notFound("Payment");
  const booking = await prisma.booking.findUniqueOrThrow({ where: { id: payment.bookingId } });
  await applyEvent(
    { kind: "succeeded", eventId: `mock_evt_${providerRef}`, providerRef, amountPaise: payment.amountPaise, raw: null },
    "mock",
  );
  return frontendBookingUrl(booking.ref, "success");
}
