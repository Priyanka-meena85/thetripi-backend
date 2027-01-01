import * as c from "@/controllers/booking.controller";
import { route } from "@/lib/http";

export const POST = route<RouteContext<"/api/bookings/[ref]/checkout">>(async (req, ctx) =>
  c.checkout(req, (await ctx.params).ref),
);
