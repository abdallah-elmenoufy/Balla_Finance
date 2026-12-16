import { describe, expect, it } from "vitest";
import { createPlan, deletePlan, payInstallment, undoInstallment } from "@/app/actions/bnpl";
import { getAccount, getInstallments, getMonthlyInstallmentsSchedule, getPlan } from "@/lib/queries";
import { addAccount, expectFails, form, run } from "./helpers";

async function plan(fields: Record<string, string | number>) {
  await run(createPlan(form({ purchase_date: "2026-12-01", first_due_date: "2027-01-31", ...fields })));
}

describe("BNPL plans", () => {
  it("splits the total evenly and puts the remainder on the last installment", async () => {
    const valu = addAccount("valU", { type: "bnpl" });
    await plan({ account_id: valu, description: "Phone", principal: "1000", fees_total: "0.01", installment_count: 3 });
    const inst = getInstallments(1);
    expect(inst.map((i) => i.amount)).toEqual([33333, 33333, 33335]);
    expect(inst.reduce((s, i) => s + i.amount, 0)).toBe(100001);
    expect(inst.map((i) => i.due_date)).toEqual(["2027-01-31", "2027-02-28", "2027-03-31"]);
    expect(getAccount(valu)!.balance).toBe(-100001);
  });

  it("paying installments moves money and clears the BNPL balance", async () => {
    const bank = addAccount("CIB", { opening: 1000000 });
    const valu = addAccount("valU", { type: "bnpl" });
    await plan({ account_id: valu, description: "TV", principal: "3000", installment_count: 3 });
    for (const i of getInstallments(1)) await payInstallment(form({ installment_id: i.id, funding_account_id: bank }));
    expect(getAccount(valu)!.balance).toBe(0);
    expect(getAccount(bank)!.balance).toBe(700000);
    expect(getPlan(1)).toMatchObject({ paid_count: 3, paid_amount: 300000, next_due: null });
  });

  it("paying the same installment twice only charges once", async () => {
    const bank = addAccount("CIB", { opening: 1000000 });
    const valu = addAccount("valU", { type: "bnpl" });
    await plan({ account_id: valu, description: "TV", principal: "3000", installment_count: 3 });
    const id = getInstallments(1)[0].id;
    await payInstallment(form({ installment_id: id, funding_account_id: bank }));
    await payInstallment(form({ installment_id: id, funding_account_id: bank }));
    expect(getAccount(bank)!.balance).toBe(900000);
  });

  it("undo restores both accounts", async () => {
    const bank = addAccount("CIB", { opening: 1000000 });
    const valu = addAccount("valU", { type: "bnpl" });
    await plan({ account_id: valu, description: "TV", principal: "3000", installment_count: 3 });
    const id = getInstallments(1)[0].id;
    await payInstallment(form({ installment_id: id, funding_account_id: bank }));
    await undoInstallment(id);
    expect(getAccount(bank)!.balance).toBe(1000000);
    expect(getAccount(valu)!.balance).toBe(-300000);
  });

  it("deleting a plan removes its purchase and payments", async () => {
    const bank = addAccount("CIB", { opening: 1000000 });
    const valu = addAccount("valU", { type: "bnpl" });
    await plan({ account_id: valu, description: "TV", principal: "3000", installment_count: 3 });
    await payInstallment(form({ installment_id: getInstallments(1)[0].id, funding_account_id: bank }));
    await run(deletePlan(1));
    expect(getAccount(bank)!.balance).toBe(1000000);
    expect(getAccount(valu)!.balance).toBe(0);
  });

  it("rejects a custom schedule that does not add up to the plan total", async () => {
    const valu = addAccount("valU", { type: "bnpl" });
    const schedule = JSON.stringify([
      { seq: 1, due_date: "2027-01-31", amount: "1000" },
      { seq: 2, due_date: "2027-02-28", amount: "1000" },
    ]);
    await expectFails(
      createPlan(form({ account_id: valu, description: "Fridge", principal: "3000", installment_count: 2, first_due_date: "2027-01-31", custom_schedule_json: schedule })),
      /add up/
    );
    expect(getAccount(valu)!.balance).toBe(0); // nothing half-saved
  });

  it("accepts a custom schedule that adds up and stores its real count", async () => {
    const valu = addAccount("valU", { type: "bnpl" });
    const schedule = JSON.stringify([
      { seq: 1, due_date: "2027-01-10", amount: "1500" },
      { seq: 2, due_date: "2027-02-10", amount: "1000" },
      { seq: 3, due_date: "2027-03-10", amount: "500" },
    ]);
    await plan({ account_id: valu, description: "Fridge", principal: "3000", installment_count: 3, custom_schedule_json: schedule });
    expect(getInstallments(1).map((i) => i.amount)).toEqual([150000, 100000, 50000]);
    expect(getPlan(1)!.installment_count).toBe(3);
  });

  it("absorbs a sub-0.05 rounding gap from the form into the last installment", async () => {
    const valu = addAccount("valU", { type: "bnpl" });
    const schedule = JSON.stringify([1, 2, 3].map((seq) => ({ seq, due_date: `2027-0${seq}-10`, amount: "333.33" })));
    await plan({ account_id: valu, description: "Phone", principal: "1000", installment_count: 3, custom_schedule_json: schedule });
    expect(getInstallments(1).map((i) => i.amount)).toEqual([33333, 33333, 33334]);
  });

  it("monthly schedule keeps currencies apart", async () => {
    const egp = addAccount("valU", { type: "bnpl" });
    const usd = addAccount("USD BNPL", { type: "bnpl", currency: "USD" });
    await plan({ account_id: egp, description: "A", principal: "1000", installment_count: 1 });
    await plan({ account_id: usd, description: "B", principal: "50", installment_count: 1 });
    const jan = getMonthlyInstallmentsSchedule().filter((g) => g.month === "2027-01");
    expect(jan).toHaveLength(1);
    const byCur = Object.fromEntries(jan[0].totals.map((t) => [t.currency, t.totalDue]));
    expect(byCur).toEqual({ EGP: 100000, USD: 5000 });
  });
});
