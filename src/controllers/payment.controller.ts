import { z } from "zod";
import { json, readQuery } from "@/lib/http";
import * as payments from "@/services/payment.service";

export async function stripeWebhook(req: Request) {
  const raw = await req.text(); // raw body is required for signature verification
  const result = await payments.handleProviderWebhook(raw, req.headers.get("stripe-signature"));
  return json(result);
}

export async function mockComplete(req: Request) {
  const { ref } = readQuery(req, z.object({ ref: z.string().regex(/^mock_[A-Za-z0-9_-]{8,40}$/) }));
  const redirectTo = await payments.completeMockPayment(ref);
  return Response.redirect(redirectTo, 303);
}
