import * as c from "@/controllers/payment.controller";
import { route } from "@/lib/http";

export const dynamic = "force-dynamic";
export const GET = route(c.mockComplete);
