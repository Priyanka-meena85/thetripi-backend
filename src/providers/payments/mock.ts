import { randomToken } from "@/lib/crypto";
import { AppError } from "@/lib/errors";
import type { PaymentProvider } from "./types";

/**
 * Local stand-in for Stripe until the client's keys arrive. Checkout "URL" points at our own
 * /api/payments/mock/complete route, which marks the payment as succeeded. Disabled in production by env.ts.
 */
export function mockPayments(appUrl: string): PaymentProvider {
  return {
    name: "mock",
    async createCheckout(req) {
      const providerRef = `mock_${randomToken(12)}`;
      const url = `${appUrl}/api/payments/mock/complete?ref=${encodeURIComponent(providerRef)}`;
      return { providerRef, url, raw: { success: req.successUrl, cancel: req.cancelUrl } };
    },
    async parseWebhook() {
      throw new AppError("NOT_FOUND", "Mock provider has no webhook");
    },
  };
}
