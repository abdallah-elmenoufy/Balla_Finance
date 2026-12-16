import { describe, expect, it } from "vitest";
import { addMonths, fmtMoney, toMinor } from "@/lib/money";

describe("toMinor", () => {
  it("converts plain amounts to minor units", () => {
    expect(toMinor("150")).toBe(15000);
    expect(toMinor("12.5")).toBe(1250);
    expect(toMinor(19.99)).toBe(1999);
    expect(toMinor("1,250.75")).toBe(125075);
    expect(toMinor("0.1", 3)).toBe(100);
  });

  it("rounds half-cent inputs correctly despite floating point", () => {
    expect(toMinor("1.005")).toBe(101);
    expect(toMinor("2.675")).toBe(268);
    expect(toMinor("1234567.89")).toBe(123456789);
  });

  it("accepts Arabic-Indic digits and the Arabic decimal separator", () => {
    expect(toMinor("١٥٠")).toBe(15000);
    expect(toMinor("١٢٫٥")).toBe(1250);
    expect(toMinor("١٬٢٥٠٫٧٥")).toBe(125075);
  });

  it("rejects garbage instead of silently keeping the leading number", () => {
    expect(() => toMinor("abc")).toThrow();
    expect(() => toMinor("12abc")).toThrow();
    expect(() => toMinor("1.2.3")).toThrow();
  });
});

describe("addMonths", () => {
  it("clamps to the end of shorter months", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29");
    expect(addMonths("2026-01-31", 2)).toBe("2026-03-31");
    expect(addMonths("2026-11-15", 3)).toBe("2027-02-15");
  });
});

describe("fmtMoney", () => {
  it("formats minor units", () => {
    expect(fmtMoney(125075, "EGP")).toBe("1,250.75 EGP");
    expect(fmtMoney(-500, "USD")).toBe("-5.00 USD");
  });
});
