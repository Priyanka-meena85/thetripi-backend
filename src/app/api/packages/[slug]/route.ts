import * as c from "@/controllers/catalog.controller";
import { route } from "@/lib/http";

export const GET = route<RouteContext<"/api/packages/[slug]">>(async (req, ctx) =>
  c.getPackage(req, (await ctx.params).slug),
);
