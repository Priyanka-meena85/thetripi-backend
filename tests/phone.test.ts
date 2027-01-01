import { describe, expect, it } from "vitest";
import { normaliseIndianMobile } from "@/lib/phone";
import { isIsoDate, todayIst } from "@/lib/dates";

describe("normaliseIndianMobile", () => {
  it.each([
    ["9876543210", "+919876543210"],
    ["+91 98765 43210", "+919876543210"],
    ["09876543210", "+919876543210"],
    ["919876543210", "+919876543210"],
  ])("%s -> %s", (input, out) => expect(normaliseIndianMobile(input)).toBe(out));

  it.each(["12345", "5876543210", "+1 415 555 0100", "98765432101", ""])("rejects %s", (input) =>
    expect(normaliseIndianMobile(input)).toBeNull(),
  );
});

describe("dates", () => {
  it("validates ISO dates strictly", () => {
    expect(isIsoDate("2027-01-07")).toBe(true);
    expect(isIsoDate("2027-02-30")).toBe(false);
    expect(isIsoDate("7-1-2027")).toBe(false);
  });
  it("uses the IST calendar day", () => {
    expect(todayIst(new Date("2027-01-01T20:00:00Z")).toISOString().slice(0, 10)).toBe("2027-01-02");
  });
});
