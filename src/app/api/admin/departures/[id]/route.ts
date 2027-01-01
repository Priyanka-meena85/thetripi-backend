import * as c from "@/controllers/admin.controller";
import { route } from "@/lib/http";

export const PATCH = route<RouteContext<"/api/admin/departures/[id]">>(async (req, ctx) =>
  c.updateDeparture(req, (await ctx.params).id),
);
