import { NextResponse, type NextRequest } from "next/server";

/**
 * CORS for the public API. Allowed origins come from CORS_ORIGINS (comma-separated).
 * Credentials are allowed so the httpOnly session cookie works from the frontend origin.
 */
const allowed = new Set(
  (process.env.CORS_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
);

function corsHeaders(origin: string | null): Record<string, string> {
  if (!origin || !allowed.has(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "600",
    Vary: "Origin",
  };
}

export function proxy(req: NextRequest) {
  const origin = req.headers.get("origin");
  const headers = corsHeaders(origin);
  if (req.method === "OPTIONS") {
    return new NextResponse(null, { status: origin && allowed.has(origin) ? 204 : 403, headers });
  }
  const res = NextResponse.next();
  for (const [k, v] of Object.entries(headers)) res.headers.set(k, v);
  return res;
}

export const config = {
  // Stripe webhooks are server-to-server; CORS is irrelevant there.
  matcher: ["/api/((?!payments/stripe/webhook).*)"],
};
