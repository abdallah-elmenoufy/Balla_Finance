"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { todayISO, toMinor } from "@/lib/money";
import { accountLedger, accountTxnCount, getAccount, getCurrency } from "@/lib/queries";

function parseAccountForm(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const type = String(formData.get("type") ?? "other");
  const currency = String(formData.get("currency") ?? "EGP");
  const dec = getCurrency(currency)?.decimals ?? 2;
  const isCredit = type === "credit_card" || type === "bnpl";

  const openingRaw = String(formData.get("opening_balance") ?? "").trim();
  let opening = openingRaw ? toMinor(openingRaw, dec) : 0;
  // If user entered a positive owed amount for a credit card, store as debt (negative balance)
  if (isCredit && opening > 0) {
    opening = -opening;
  }

  const creditRaw = String(formData.get("credit_limit") ?? "").trim();
  const credit_limit = creditRaw ? toMinor(creditRaw, dec) : null;
  const dueRaw = String(formData.get("due_day") ?? "").trim();
  const due_day = dueRaw ? Math.min(31, Math.max(1, Number(dueRaw))) : null;
  const statementRaw = String(formData.get("statement_day") ?? "").trim();
  const statement_day = statementRaw ? Math.min(31, Math.max(1, Number(statementRaw))) : null;
  const emoji = String(formData.get("emoji") ?? "").trim() || null;
  return { name, type, currency, opening, credit_limit, due_day, statement_day, emoji };
}

export async function createAccount(formData: FormData): Promise<void> {
  await requireAuth();
  const f = parseAccountForm(formData);
  if (!f.name) return;
  db()
    .prepare(
      "INSERT INTO accounts (name, type, currency, opening_balance, credit_limit, due_day, statement_day, emoji) VALUES (?,?,?,?,?,?,?,?)"
    )
    .run(f.name, f.type, f.currency, f.opening, f.credit_limit, f.due_day, f.statement_day, f.emoji);
  revalidatePath("/", "layout");
}

export async function updateAccount(id: number, formData: FormData): Promise<void> {
  await requireAuth();
  const f = parseAccountForm(formData);
  if (!f.name) return;
  db()
    .prepare(
      "UPDATE accounts SET name=?, type=?, currency=?, opening_balance=?, credit_limit=?, due_day=?, statement_day=?, emoji=? WHERE id=?"
    )
    .run(f.name, f.type, f.currency, f.opening, f.credit_limit, f.due_day, f.statement_day, f.emoji, id);
  revalidatePath("/", "layout");
}

/** Archives if the account has transactions, hard-deletes if empty. */
export async function deleteAccount(id: number): Promise<void> {
  await requireAuth();
  if (accountTxnCount(id) > 0) {
    db().prepare("UPDATE accounts SET archived=1 WHERE id=?").run(id);
  } else {
    db().prepare("DELETE FROM accounts WHERE id=?").run(id);
  }
  revalidatePath("/", "layout");
}

export async function unarchiveAccount(id: number): Promise<void> {
  await requireAuth();
  db().prepare("UPDATE accounts SET archived=0 WHERE id=?").run(id);
  revalidatePath("/", "layout");
}

/**
 * Set the total owed on a credit card without entering each purchase.
 * The user types what they owe now (e.g. 30,000); the app records the
 * difference from the last known figure as one balance-update movement, so
 * the card's history shows how the debt moved over time.
 */
export async function updateCardOwed(accountId: number, formData: FormData): Promise<void> {
  await requireAuth();
  const account = getAccount(accountId);
  if (!account || account.type !== "credit_card") throw new Error("Not a credit card");
  const dec = getCurrency(account.currency)?.decimals ?? 2;
  const owedRaw = String(formData.get("owed") ?? "").trim();
  if (!owedRaw) throw new Error("Enter the amount you owe");
  const owed = Math.abs(toMinor(owedRaw, dec));
  const date = String(formData.get("date") ?? "").trim() || todayISO();
  const notes = String(formData.get("notes") ?? "").trim() || null;

  // Balance as of that date (ledger is newest first).
  const before = accountLedger(accountId).find((e) => e.txn.date <= date);
  const balance = before ? before.balance : account.opening_balance;
  const delta = -owed - balance;
  if (delta === 0) return;

  db()
    .prepare(
      "INSERT INTO transactions (type, date, description, account_id, amount, notes) VALUES ('adjustment', ?, ?, ?, ?, ?)"
    )
    .run(date, "تحديث المبلغ المستحق على البطاقة", accountId, delta, notes);
  revalidatePath("/", "layout");
}
