export type CheckoutRequest = {
  bookingId: string;
  bookingRef: string;
  description: string;
  unitAmountPaise: number;
  quantity: number;
  currency: string;
  customerPhone: string;
  customerEmail?: string | null;
  expiresAt: Date;
  successUrl: string;
  cancelUrl: string;
};

export type CheckoutSession = { providerRef: string; url: string; raw?: unknown };

/** Normalised outcome of a verified provider webhook. */
export type PaymentEvent =
  | { kind: "succeeded"; eventId: string; providerRef: string; amountPaise: number | null; raw: unknown }
  | { kind: "failed" | "expired"; eventId: string; providerRef: string; raw: unknown }
  | { kind: "ignored"; eventId: string; type: string };

export interface PaymentProvider {
  readonly name: "stripe" | "mock";
  createCheckout(req: CheckoutRequest): Promise<CheckoutSession>;
  /** Verifies the signature on the raw body and normalises the event. Throws on a bad signature. */
  parseWebhook(rawBody: string, signature: string | null): Promise<PaymentEvent>;
}
