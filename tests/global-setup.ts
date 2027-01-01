import { execSync } from "node:child_process";

const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgresql://tripi:tripi_dev_only@127.0.0.1:55434/tripi_test";

/** Applies pending migrations to the dedicated test database (non-destructive). Tests truncate tables themselves. */
export default function setup() {
  if (!TEST_DATABASE_URL.includes("_test")) throw new Error("Refusing to run tests against a non-test database");
  execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL }, stdio: "pipe" });
}
