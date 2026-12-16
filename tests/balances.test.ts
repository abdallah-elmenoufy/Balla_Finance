import { describe, expect, it } from "vitest";
import { createTxn, deleteTxn } from "@/app/actions/transactions";
import { accountLedger, getAccount, getCreditCardsStatus } from "@/lib/queries";
import { addAccount, expectFails, form, run } from "./helpers";

describe("account balances", () => {
  it("derives balance from opening, income, expense and transfers", async () => {
    const bank = addAccount("CIB", { opening: 100000 });
    const cash = addAccount("Cash");
    await run(createTxn(form({ type: "income", account_id: bank, amount: "5000", date: "2026-12-01" })));
    await run(createTxn(form({ type: "expense", account_id: bank, amount: "250.50", date: "2026-12-02" })));
    await run(createTxn(form({ type: "transfer", account_id: bank, to_account_id: cash, amount: "1000", date: "2026-12-03" })));

    expect(getAccount(bank)!.balance).toBe(100000 + 500000 - 25050 - 100000);
    expect(getAccount(cash)!.balance).toBe(100000);
  });

  it("running ledger ends at the derived balance", async () => {
    const bank = addAccount("CIB", { opening: 50000 });
    await run(createTxn(form({ type: "income", account_id: bank, amount: "100", date: "2026-12-01" })));
    await run(createTxn(form({ type: "expense", account_id: bank, amount: "30", date: "2026-12-05" })));
    const ledger = accountLedger(bank);
    expect(ledger[0].balance).toBe(getAccount(bank)!.balance);
    expect(ledger.map((e) => e.delta)).toEqual([-3000, 10000]);
  });

  it("cross-currency transfer credits the destination in its own currency", async () => {
    const usd = addAccount("USD acct", { currency: "USD", opening: 100000 });
    const egp = addAccount("EGP acct");
    await run(createTxn(form({ type: "transfer", account_id: usd, to_account_id: egp, amount: "100", to_amount: "5000", date: "2026-12-01" })));
    expect(getAccount(usd)!.balance).toBe(90000);
    expect(getAccount(egp)!.balance).toBe(500000);
  });

  it("refuses a cross-currency transfer without a destination amount", async () => {
    const usd = addAccount("USD acct", { currency: "USD", opening: 100000 });
    const egp = addAccount("EGP acct");
    await expectFails(
      createTxn(form({ type: "transfer", account_id: usd, to_account_id: egp, amount: "100", date: "2026-12-01" })),
      /destination/
    );
  });

  it("rejects zero and negative amounts", async () => {
    const bank = addAccount("CIB");
    await expectFails(createTxn(form({ type: "expense", account_id: bank, amount: "0" })), /positive/);
    await expectFails(createTxn(form({ type: "expense", account_id: bank, amount: "-5" })), /positive/);
  });

  it("deleting a transaction restores the balance", async () => {
    const bank = addAccount("CIB", { opening: 10000 });
    await run(createTxn(form({ type: "expense", account_id: bank, amount: "40" })));
    await deleteTxn(1);
    expect(getAccount(bank)!.balance).toBe(10000);
  });
});

describe("credit card watchlist", () => {
  it("reports owed amount and utilization from a negative card balance", async () => {
    const card = addAccount("Visa", { type: "credit_card", credit_limit: 2000000, due_day: 25 });
    await run(createTxn(form({ type: "expense", account_id: card, amount: "5000" })));
    const [s] = getCreditCardsStatus();
    expect(s.owed_amount).toBe(500000);
    expect(s.utilization_percent).toBe(25);
    expect(s.status).not.toBe("paid");
  });

  it("marks a card paid once a transfer clears it", async () => {
    const bank = addAccount("CIB", { opening: 1000000 });
    const card = addAccount("Visa", { type: "credit_card", credit_limit: 2000000, due_day: 25 });
    await run(createTxn(form({ type: "expense", account_id: card, amount: "5000" })));
    await run(createTxn(form({ type: "transfer", account_id: bank, to_account_id: card, amount: "5000" })));
    expect(getCreditCardsStatus()[0].status).toBe("paid");
  });
});
