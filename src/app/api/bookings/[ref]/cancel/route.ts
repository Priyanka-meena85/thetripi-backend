import * as c from "@/controllers/booking.controller";
import { route } from "@/lib/http";

export const POST = route<RouteContext<"/api/bookings/[ref]/cancel">>(async (req, ctx) =>
  c.cancel(req, (await ctx.params).ref),
);
