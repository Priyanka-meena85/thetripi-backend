import { z } from "zod";

const csv = z
  .string()
  .default("")
  .transform((s) =>
    s
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean),
  );

const EnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    DATABASE_URL: z.string().url(),
    APP_URL: z.string().url().default("http://localhost:4000"),
    FRONTEND_URL: z.string().url().default("http://localhost:3000"),
    CORS_ORIGINS: csv,
    OTP_PEPPER: z.string().min(32, "OTP_PEPPER must be at least 32 characters"),
    ADMIN_API_KEY: z.string().min(32, "ADMIN_API_KEY must be at least 32 characters"),
    SESSION_TTL_DAYS: z.coerce.number().int().positive().default(30),
    BOOKING_HOLD_MINUTES: z.coerce.number().int().min(5).max(120).default(30),

    SMS_PROVIDER: z.enum(["console", "msg91"]).default("console"),
    MSG91_AUTH_KEY: z.string().optional(),
    MSG91_TEMPLATE_ID: z.string().optional(),

    PAYMENT_PROVIDER: z.enum(["mock", "stripe"]).default("mock"),
    STRIPE_SECRET_KEY: z.string().optional(),
    STRIPE_WEBHOOK_SECRET: z.string().optional(),
    PAYMENT_CURRENCY: z.string().length(3).default("inr"),
  })
  .superRefine((e, ctx) => {
    const need = (cond: boolean, keys: (keyof typeof e)[], why: string) => {
      if (!cond) return;
      for (const k of keys) {
        if (!e[k]) ctx.addIssue({ code: "custom", path: [k], message: `${String(k)} is required when ${why}` });
      }
    };
    need(e.SMS_PROVIDER === "msg91", ["MSG91_AUTH_KEY", "MSG91_TEMPLATE_ID"], "SMS_PROVIDER=msg91");
    need(e.PAYMENT_PROVIDER === "stripe", ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"], "PAYMENT_PROVIDER=stripe");
    if (e.NODE_ENV === "production" && e.SMS_PROVIDER === "console") {
      ctx.addIssue({ code: "custom", path: ["SMS_PROVIDER"], message: "console SMS provider is not allowed in production" });
    }
    if (e.NODE_ENV === "production" && e.PAYMENT_PROVIDER === "mock") {
      ctx.addIssue({ code: "custom", path: ["PAYMENT_PROVIDER"], message: "mock payments are not allowed in production" });
    }
  });

export type Env = z.infer<typeof EnvSchema>;

let cached: Env | undefined;

/** Validated environment. Throws with a readable list of problems (never values) on first access. */
export function env(): Env {
  if (cached) return cached;
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Invalid environment configuration:\n${problems}`);
  }
  cached = parsed.data;
  return cached;
}

/** Test helper: forget the cached env so tests can change process.env. */
export function resetEnvCache(): void {
  cached = undefined;
}
