import { describe, expect, it } from "vitest";
import { computeMomentum, shiftYm } from "@/lib/momentum";

describe("repayment momentum", () => {
  it("shifts months across year boundaries", () => {
    expect(shiftYm("2026-01", -1)).toBe("2025-12");
    expect(shiftYm("2026-12", 1)).toBe("2027-01");
  });

  it("counts a streak ending this month and projects the freedom month", () => {
    const m = new Map([
      ["2026-10", 3000],
      ["2026-11", 3000],
      ["2026-12", 3000],
    ]);
    const r = computeMomentum("EGP", m, 9000, "2026-12");
    expect(r.streak).toBe(3);
    expect(r.monthlyPace).toBe(3000);
    expect(r.monthsLeft).toBe(3);
    expect(r.freedomYm).toBe("2027-03");
    expect(r.months).toHaveLength(12);
  });

  it("does not break the streak when the current month is still empty", () => {
    const m = new Map([
      ["2026-10", 1000],
      ["2026-11", 2000],
    ]);
    const r = computeMomentum("EGP", m, 2000, "2026-12");
    expect(r.streak).toBe(2);
    expect(r.thisMonth).toBe(0);
    expect(r.monthlyPace).toBe(1000); // (0 + 1000 + 2000) / 3 over Sep..Nov
    expect(r.monthsLeft).toBe(2);
    expect(r.freedomYm).toBe("2027-01"); // December counts as the first remaining month
  });

  it("has no projection without any recent payments", () => {
    const r = computeMomentum("EGP", new Map([["2025-01", 500]]), 5000, "2026-12");
    expect(r.streak).toBe(0);
    expect(r.monthsLeft).toBeNull();
    expect(r.freedomYm).toBeNull();
  });

  it("reports zero months left when nothing remains", () => {
    const r = computeMomentum("EGP", new Map(), 0, "2026-12");
    expect(r.monthsLeft).toBe(0);
  });
});
