import Stripe from "stripe";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import type { PaymentProvider } from "./types";

const MIN_STRIPE_EXPIRY_MS = 30 * 60 * 1000 + 30_000; // Stripe requires >= 30 min

/** Stripe Checkout (hosted page). Activated by PAYMENT_PROVIDER=stripe with STRIPE_* keys. */
export function stripePayments(secretKey: string, webhookSecret: string): PaymentProvider {
  const stripe = new Stripe(secretKey);
  return {
    name: "stripe",
    async createCheckout(req) {
      const expiresAtMs = Math.max(req.expiresAt.getTime(), Date.now() + MIN_STRIPE_EXPIRY_MS);
      try {
        const session = await stripe.checkout.sessions.create({
          mode: "payment",
          client_reference_id: req.bookingRef,
          metadata: { bookingId: req.bookingId, bookingRef: req.bookingRef },
          payment_intent_data: { metadata: { bookingId: req.bookingId, bookingRef: req.bookingRef } },
          line_items: [
            {
              quantity: req.quantity,
              price_data: {
                currency: req.currency,
                unit_amount: req.unitAmountPaise,
                product_data: { name: req.description },
              },
            },
          ],
          customer_email: req.customerEmail ?? undefined,
          expires_at: Math.floor(expiresAtMs / 1000),
          success_url: req.successUrl,
          cancel_url: req.cancelUrl,
        });
        if (!session.url) throw new Error("Stripe returned no checkout URL");
        return { providerRef: session.id, url: session.url, raw: { id: session.id } };
      } catch (err) {
        logger.error("stripe_checkout_failed", { err: err instanceof Error ? err.message : String(err) });
        throw new AppError("PAYMENT_PROVIDER_ERROR", "Payment could not be started. Please try again.");
      }
    },

    async parseWebhook(rawBody, signature) {
      if (!signature) throw new AppError("BAD_REQUEST", "Missing signature");
      let event: Stripe.Event;
      try {
        event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
      } catch {
        throw new AppError("BAD_REQUEST", "Invalid signature");
      }
      switch (event.type) {
        case "checkout.session.completed":
        case "checkout.session.async_payment_succeeded": {
          const s = event.data.object;
          if (s.payment_status !== "paid") return { kind: "ignored", eventId: event.id, type: event.type };
          return { kind: "succeeded", eventId: event.id, providerRef: s.id, amountPaise: s.amount_total, raw: { id: s.id } };
        }
        case "checkout.session.async_payment_failed":
          return { kind: "failed", eventId: event.id, providerRef: event.data.object.id, raw: { id: event.data.object.id } };
        case "checkout.session.expired":
          return { kind: "expired", eventId: event.id, providerRef: event.data.object.id, raw: { id: event.data.object.id } };
        default:
          return { kind: "ignored", eventId: event.id, type: event.type };
      }
    },
  };
}
