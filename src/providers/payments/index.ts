import { env } from "@/lib/env";
import { mockPayments } from "./mock";
import { stripePayments } from "./stripe";
import type { PaymentProvider } from "./types";

let instance: PaymentProvider | undefined;

export function paymentProvider(): PaymentProvider {
  if (instance) return instance;
  const e = env();
  instance =
    e.PAYMENT_PROVIDER === "stripe"
      ? stripePayments(e.STRIPE_SECRET_KEY!, e.STRIPE_WEBHOOK_SECRET!)
      : mockPayments(e.APP_URL);
  return instance;
}

export type { PaymentProvider, PaymentEvent, CheckoutRequest } from "./types";
