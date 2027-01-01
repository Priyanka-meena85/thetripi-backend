import { prisma } from "@/lib/db";
import { json, route } from "@/lib/http";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  await prisma.$queryRaw`SELECT 1`;
  return json({ ok: true, service: "thetripi-api", time: new Date().toISOString() });
});
