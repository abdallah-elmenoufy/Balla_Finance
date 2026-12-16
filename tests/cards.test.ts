import { describe, expect, it } from "vitest";
import { createTxn } from "@/app/actions/transactions";
import { updateCardOwed } from "@/app/actions/accounts";
import { getAccount, getCardDebtTotals, getCardUpdates, getCreditCardsStatus } from "@/lib/queries";
import { cardCycle } from "@/lib/cardCycle";
import { db } from "@/lib/db";
import { addAccount, expectFails, form, run } from "./helpers";

describe("card billing cycle", () => {
  // Statement closes on the 15th, bill due on the 10th of the next month.
  it("before the due date, watches the bill from the last statement", () => {
    const c = cardCycle(10, 15, "2026-12-05");
    expect(c.last_statement_date).toBe("2026-11-15");
    expect(c.next_statement_date).toBe("2026-12-15");
    expect(c.due_date).toBe("2026-12-10");
    expect(c.days_left).toBe(5);
    // Buying today lands on the Dec 15 statement, due Jan 10.
    expect(c.buy_today_due_date).toBe("2027-01-10");
    expect(c.buy_today_free_days).toBe(36);
    expect(c.best_buy_day).toBe(16);
  });

  it("after the due date, moves to the next bill", () => {
    const c = cardCycle(10, 15, "2026-12-12");
    expect(c.due_date).toBe("2027-01-10");
  });

  it("buying the day after the statement gives the longest free period", () => {
    const c = cardCycle(10, 15, "2026-12-16");
    expect(c.last_statement_date).toBe("2026-12-15");
    expect(c.buy_today_due_date).toBe("2027-02-10");
    expect(c.buy_today_free_days).toBe(56);
  });

  it("statement on the due-date day itself", () => {
    // Due 25th, statement 5th: Dec 5 statement is due Dec 25.
    const c = cardCycle(25, 5, "2026-12-20");
    expect(c.due_date).toBe("2026-12-25");
    expect(c.buy_today_due_date).toBe("2027-01-25");
  });

  it("clamps day 31 in short months", () => {
    const c = cardCycle(31, 20, "2027-02-21");
    expect(c.last_statement_date).toBe("2027-02-20");
    expect(c.due_date).toBe("2027-02-28");
  });

  it("without a statement day, uses the next due day", () => {
    const c = cardCycle(25, null, "2026-12-26");
    expect(c.due_date).toBe("2027-01-25");
    expect(c.buy_today_due_date).toBeNull();
  });
});

describe("updating the owed amount on a card", () => {
  it("records only the difference, and the card shows the typed total", async () => {
    const card = addAccount("NBE Visa", { type: "credit_card", opening: -3000000, due_day: 10 }); // owes 30,000
    await run(updateCardOwed(card, form({ owed: "40000", date: "2026-12-01" })));
    expect(getAccount(card)!.balance).toBe(-4000000);

    // Paid 20,000 from the bank, then spent 10,000 more: typed total is 30,000.
    const bank = addAccount("Bank", { opening: 10000000 });
    await run(createTxn(form({ type: "transfer", account_id: bank, to_account_id: card, amount: "20000", date: "2026-12-05" })));
    await run(updateCardOwed(card, form({ owed: "30,000", date: "2026-12-12", notes: "from app" })));
    expect(getAccount(card)!.balance).toBe(-3000000);

    const updates = getCardUpdates(card);
    expect(updates.map((u) => [u.date, u.owed, u.change])).toEqual([
      ["2026-12-12", 3000000, 1000000], // 10,000 new spending beyond the payment
      ["2026-12-01", 4000000, 1000000],
    ]);
    expect(updates[0].note).toBe("from app");
  });

  it("a lower total is shown as paid down", async () => {
    const card = addAccount("CIB", { type: "credit_card", opening: -2000000, due_day: 10 });
    await run(updateCardOwed(card, form({ owed: "5000", date: "2026-12-01" })));
    expect(getCardUpdates(card)[0].change).toBe(-1500000);
  });

  it("does nothing when the amount hasn't changed", async () => {
    const card = addAccount("CIB", { type: "credit_card", opening: -2000000, due_day: 10 });
    await run(updateCardOwed(card, form({ owed: "20000" })));
    expect(getCardUpdates(card)).toHaveLength(0);
  });

  it("refuses non-card accounts and empty amounts", async () => {
    const bank = addAccount("Bank");
    await expectFails(updateCardOwed(bank, form({ owed: "100" })));
    const card = addAccount("CIB", { type: "credit_card", due_day: 10 });
    await expectFails(updateCardOwed(card, form({ owed: "" })));
  });

  it("card debt totals and status include the latest update", async () => {
    const card = addAccount("CIB", { type: "credit_card", due_day: 10 });
    db().prepare("UPDATE accounts SET statement_day=15 WHERE id=?").run(card);
    await run(updateCardOwed(card, form({ owed: "12000", date: "2026-12-14" })));
    expect(getCardDebtTotals()).toEqual([{ currency: "EGP", owed: 1200000, cards: 1 }]);
    const s = getCreditCardsStatus("2026-12-16")[0];
    expect(s.owed_amount).toBe(1200000);
    expect(s.next_due_date).toBe("2027-01-10");
    expect(s.last_update?.owed).toBe(1200000);
  });
});
