import { db } from "@/lib/db";

export function form(fields: Record<string, string | number | undefined>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) if (v !== undefined) f.set(k, String(v));
  return f;
}

/** Runs a server action, swallowing the redirect it ends with. */
export async function run(p: Promise<unknown>): Promise<void> {
  try {
    await p;
  } catch (e) {
    if (!(e as { redirectTo?: string }).redirectTo) throw e;
  }
}

export function addAccount(
  name: string,
  opts: { type?: string; currency?: string; opening?: number; credit_limit?: number; due_day?: number } = {}
): number {
  const r = db()
    .prepare(
      "INSERT INTO accounts (name, type, currency, opening_balance, credit_limit, due_day) VALUES (?,?,?,?,?,?)"
    )
    .run(name, opts.type ?? "bank", opts.currency ?? "EGP", opts.opening ?? 0, opts.credit_limit ?? null, opts.due_day ?? null);
  return Number(r.lastInsertRowid);
}

export function addPerson(
  name: string,
  opts: { initial?: number; currency?: string; type?: "debt" | "receivable" } = {}
): number {
  const r = db()
    .prepare("INSERT INTO people (name, initial_debt, initial_currency, initial_type) VALUES (?,?,?,?)")
    .run(name, opts.initial ?? 0, opts.currency ?? "EGP", opts.type ?? "debt");
  return Number(r.lastInsertRowid);
}

/** Expects a server action to fail with a real error (not the redirect it ends with on success). */
export async function expectFails(p: Promise<unknown>, message?: RegExp): Promise<void> {
  let err: unknown;
  try {
    await p;
  } catch (e) {
    err = e;
  }
  if (!err || (err as { redirectTo?: string }).redirectTo) throw new Error("expected the action to fail");
  if (message && !message.test((err as Error).message)) throw new Error(`unexpected error: ${(err as Error).message}`);
}
