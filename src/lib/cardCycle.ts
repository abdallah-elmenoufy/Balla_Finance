/**
 * Credit-card billing-cycle math (pure, no DB) so it can be tested on its own.
 *
 * How a card works:
 * - On the statement day the bank closes the bill: everything spent since the
 *   previous statement goes onto it.
 * - That bill must be paid by the due day that follows. Pay it in full and no
 *   interest is charged; pay late or only part of it and interest starts.
 * - So a purchase made the day after the statement day has the longest
 *   interest-free time (often ~55 days); one made on the statement day the shortest.
 *
 * All dates are local calendar dates as "YYYY-MM-DD".
 */

export interface CardCycle {
  /** The last statement closing date on or before today (null if no statement day set). */
  last_statement_date: string | null;
  /** The next statement closing date after today (null if no statement day set). */
  next_statement_date: string | null;
  /** The due date of the bill you should be paying now. */
  due_date: string;
  /** Days from today to due_date (negative = past). */
  days_left: number;
  /** If you buy something today, it's interest-free until this date. */
  buy_today_due_date: string | null;
  /** Days of interest-free time for a purchase made today. */
  buy_today_free_days: number | null;
  /** Best day of the month to buy (day after the statement day). */
  best_buy_day: number | null;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function iso(y: number, m: number, d: number): string {
  return `${y}-${pad(m + 1)}-${pad(d)}`;
}

/** The date with `day` in the given month, clamped to the month's last day. */
function clampDate(y: number, m: number, day: number): Date {
  const max = new Date(y, m + 1, 0).getDate();
  return new Date(y, m, Math.min(day, max));
}

function toIso(d: Date): string {
  return iso(d.getFullYear(), d.getMonth(), d.getDate());
}

function parse(isoDate: string): Date {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function daysBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

/** First date on or after `from` whose day-of-month is `day` (clamped for short months). */
function onOrAfter(from: Date, day: number): Date {
  const same = clampDate(from.getFullYear(), from.getMonth(), day);
  if (same >= from) return same;
  return clampDate(from.getFullYear(), from.getMonth() + 1, day);
}

/** First date strictly after `from` whose day-of-month is `day`. */
function after(from: Date, day: number): Date {
  const next = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 1);
  return onOrAfter(next, day);
}

/** Last date on or before `from` whose day-of-month is `day`. */
function onOrBefore(from: Date, day: number): Date {
  const same = clampDate(from.getFullYear(), from.getMonth(), day);
  if (same <= from) return same;
  return clampDate(from.getFullYear(), from.getMonth() - 1, day);
}

export function cardCycle(
  dueDay: number,
  statementDay: number | null,
  todayIso: string
): CardCycle {
  const today = parse(todayIso);

  if (statementDay == null) {
    // Without a statement day we only know the due day: watch its next occurrence.
    const due = onOrAfter(today, dueDay);
    return {
      last_statement_date: null,
      next_statement_date: null,
      due_date: toIso(due),
      days_left: daysBetween(today, due),
      buy_today_due_date: null,
      buy_today_free_days: null,
      best_buy_day: null,
    };
  }

  const lastStatement = onOrBefore(today, statementDay);
  const nextStatement = after(today, statementDay);
  const lastBillDue = after(lastStatement, dueDay);
  // Once the last bill's due date has passed, the next bill is the one to watch.
  const due = lastBillDue >= today ? lastBillDue : after(nextStatement, dueDay);

  // A purchase today lands on the next statement that closes on or after today.
  const closesOn = onOrAfter(today, statementDay);
  const buyDue = after(closesOn, dueDay);

  return {
    last_statement_date: toIso(lastStatement),
    next_statement_date: toIso(nextStatement),
    due_date: toIso(due),
    days_left: daysBetween(today, due),
    buy_today_due_date: toIso(buyDue),
    buy_today_free_days: daysBetween(today, buyDue),
    best_buy_day: (statementDay % 31) + 1,
  };
}
