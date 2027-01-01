import * as c from "@/controllers/booking.controller";
import { route } from "@/lib/http";

export const GET = route<RouteContext<"/api/bookings/[ref]">>(async (req, ctx) => c.getMine(req, (await ctx.params).ref));
