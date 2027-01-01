import * as c from "@/controllers/admin.controller";
import { route } from "@/lib/http";

export const POST = route<RouteContext<"/api/admin/packages/[slug]/status">>(async (req, ctx) =>
  c.setPackageStatus(req, (await ctx.params).slug),
);
