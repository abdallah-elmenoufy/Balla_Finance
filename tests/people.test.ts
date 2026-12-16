import { describe, expect, it } from "vitest";
import { createTxn } from "@/app/actions/transactions";
import {
  getAccount,
  getOverallDebtSummary,
  getPersonBalances,
  getPersonDebtSummaries,
  getPersonReceivableSummaries,
  personBalanceBefore,
  personLedger,
} from "@/lib/queries";
import { addAccount, addPerson, form, run } from "./helpers";

const bal = (pid: number, cur: string) =>
  getPersonBalances().find((b) => b.person_id === pid && b.currency === cur)?.balance ?? 0;

describe("family debts (amanah)", () => {
  it("initial debt counts as owed without touching any account", () => {
    const bank = addAccount("CIB", { opening: 10000 });
    const p = addPerson("Uncle", { initial: 1000000 });
    expect(bal(p, "EGP")).toBe(1000000);
    expect(getAccount(bank)!.balance).toBe(10000);
    const [s] = getPersonDebtSummaries();
    expect(s).toMatchObject({ remaining: 1000000, progress: 0, is_settled: false });
  });

  it("repayment reduces debt and the paying account", async () => {
    const bank = addAccount("CIB", { opening: 2000000 });
    const p = addPerson("Uncle", { initial: 1000000 });
    await run(createTxn(form({ type: "person_out", account_id: bank, person_id: p, amount: "2500" })));
    expect(getAccount(bank)!.balance).toBe(2000000 - 250000);
    expect(bal(p, "EGP")).toBe(750000);
    expect(getPersonDebtSummaries()[0]).toMatchObject({ repaid: 250000, remaining: 750000, progress: 25 });
  });

  it("pays a USD debt from an EGP account using the exchange rate", async () => {
    const bank = addAccount("CIB", { opening: 10000000 });
    const p = addPerson("Brother", { initial: 100000, currency: "USD" }); // $1,000
    await run(
      createTxn(form({ type: "person_out", account_id: bank, person_id: p, amount: "25000", person_currency: "USD", exchange_rate: "50" }))
    );
    expect(getAccount(bank)!.balance).toBe(10000000 - 2500000); // 25,000 EGP out
    expect(bal(p, "USD")).toBe(50000); // $500 left
    const [s] = getPersonDebtSummaries();
    expect(s).toMatchObject({ currency: "USD", repaid: 50000, remaining: 50000, progress: 50 });
  });

  it("a negative adjustment lowers the debt in the summary as well as the balance", async () => {
    addAccount("CIB");
    const p = addPerson("Uncle", { initial: 1000000 });
    await run(
      createTxn(form({ type: "adjustment", adjust_target: "person", person_id: p, person_currency: "EGP", person_amount: "-1000" }))
    );
    expect(bal(p, "EGP")).toBe(900000);
    expect(getPersonDebtSummaries()[0].remaining).toBe(900000);
  });

  it("overall summary adds people of the same currency only", async () => {
    addPerson("A", { initial: 100000 });
    addPerson("B", { initial: 300000 });
    addPerson("C", { initial: 50000, currency: "USD" });
    const egp = getOverallDebtSummary("EGP");
    expect(egp.total_remaining).toBe(400000);
    expect(egp.active_debts_count).toBe(2);
    expect(getOverallDebtSummary("USD").total_remaining).toBe(50000);
  });

  it("over-payment settles the debt at 100% and never shows negative remaining", async () => {
    const bank = addAccount("CIB", { opening: 10000000 });
    const p = addPerson("Uncle", { initial: 100000 });
    await run(createTxn(form({ type: "person_out", account_id: bank, person_id: p, amount: "1500" })));
    expect(getPersonDebtSummaries()[0]).toMatchObject({ remaining: 0, progress: 100, is_settled: true });
  });

  it("statement opening balance plus period ledger equals the full ledger", async () => {
    const bank = addAccount("CIB", { opening: 10000000 });
    const p = addPerson("Uncle", { initial: 1000000 });
    await run(createTxn(form({ type: "person_out", account_id: bank, person_id: p, amount: "1000", date: "2026-10-05" })));
    await run(createTxn(form({ type: "person_out", account_id: bank, person_id: p, amount: "2000", date: "2026-11-05" })));
    await run(createTxn(form({ type: "person_in", account_id: bank, person_id: p, amount: "500", date: "2026-12-05" })));
    const full = personLedger(p);
    const opening = personBalanceBefore(p, "2026-11-01");
    expect(opening.get("EGP")).toBe(900000);
    const period = personLedger(p, "2026-11-01", undefined, opening);
    expect(period.at(-1)!.balance).toBe(full.at(-1)!.balance);
    expect(full.at(-1)!.balance).toBe(bal(p, "EGP"));
  });
});

describe("receivables (money owed to me)", () => {
  it("lending and collecting move the receivable and the account", async () => {
    const bank = addAccount("CIB", { opening: 1000000 });
    const p = addPerson("Friend", { initial: 200000, type: "receivable" });
    await run(createTxn(form({ type: "person_out", account_id: bank, person_id: p, amount: "1000" })));
    await run(createTxn(form({ type: "person_in", account_id: bank, person_id: p, amount: "500" })));
    expect(getAccount(bank)!.balance).toBe(1000000 - 100000 + 50000);
    expect(bal(p, "EGP")).toBe(-250000); // they owe me 2,500
    const [s] = getPersonReceivableSummaries();
    expect(s).toMatchObject({ total_receivable_original: 300000, collected: 50000, remaining: 250000 });
  });

  it("collects a USD receivable into an EGP account", async () => {
    const bank = addAccount("CIB");
    const p = addPerson("Friend", { initial: 20000, currency: "USD", type: "receivable" });
    await run(
      createTxn(form({ type: "person_in", account_id: bank, person_id: p, amount: "5000", person_currency: "USD", exchange_rate: "50" }))
    );
    expect(getAccount(bank)!.balance).toBe(500000);
    expect(getPersonReceivableSummaries()[0]).toMatchObject({ collected: 10000, remaining: 10000 });
  });
});

describe("receivable adjustments", () => {
  it("a negative adjustment raises what they owe me in the summary and the balance alike", async () => {
    const p = addPerson("Friend", { initial: 100000, type: "receivable" });
    await run(
      createTxn(form({ type: "adjustment", adjust_target: "person", person_id: p, person_currency: "EGP", person_amount: "-200" }))
    );
    expect(bal(p, "EGP")).toBe(-120000);
    expect(getPersonReceivableSummaries()[0].remaining).toBe(120000);
  });
});
