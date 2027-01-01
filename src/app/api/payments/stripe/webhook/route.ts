import * as c from "@/controllers/payment.controller";
import { route } from "@/lib/http";

export const POST = route(c.stripeWebhook);
