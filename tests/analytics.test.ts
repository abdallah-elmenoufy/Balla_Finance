import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTxn } from "@/app/actions/transactions";
import { getAnalyticsData } from "@/lib/queries";
import { addAccount, addPerson, form, run } from "./helpers";

describe("analytics", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 16, 12));
  });
  afterEach(() => vi.useRealTimers());

  it("counts only repayments to people I owe, in the debt's currency", async () => {
    const bank = addAccount("CIB", { opening: 100000000 });
    const uncle = addPerson("Uncle", { initial: 1000000 });
    const brother = addPerson("Brother", { initial: 100000, currency: "USD" });
    const friend = addPerson("Friend", { type: "receivable" });
    await run(createTxn(form({ type: "person_out", account_id: bank, person_id: uncle, amount: "1000", date: "2026-12-02" })));
    await run(createTxn(form({ type: "person_out", account_id: bank, person_id: friend, amount: "5000", date: "2026-12-03" })));
    await run(
      createTxn(form({ type: "person_out", account_id: bank, person_id: brother, amount: "25000", person_currency: "USD", exchange_rate: "50", date: "2026-12-04" }))
    );

    const egp = getAnalyticsData("month", "EGP");
    expect(egp.totals.debt_repaid).toBe(100000); // only the uncle's 1,000 EGP
    const usd = getAnalyticsData("month", "USD");
    expect(usd.totals.debt_repaid).toBe(50000); // $500 off the brother's debt
  });

  it("burn-down starts from what was owed at the start of the period", async () => {
    const bank = addAccount("CIB", { opening: 100000000 });
    const uncle = addPerson("Uncle", { initial: 1000000 });
    await run(createTxn(form({ type: "person_out", account_id: bank, person_id: uncle, amount: "4000", date: "2026-06-10" })));
    await run(createTxn(form({ type: "person_out", account_id: bank, person_id: uncle, amount: "1000", date: "2026-12-02" })));

    const month = getAnalyticsData("month", "EGP");
    expect(month.intervals[0].remaining_debt).toBe(500000);
    expect(month.intervals.at(-1)!.remaining_debt).toBe(500000);
    const year = getAnalyticsData("year", "EGP");
    expect(year.intervals[5].remaining_debt).toBe(600000); // after June
  });
});
