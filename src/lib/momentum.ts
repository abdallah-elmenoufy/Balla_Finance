/**
 * Repayment momentum: how steadily debts are being paid, and when they
 * would be gone at the current pace. Pure functions so they can be tested.
 */

export interface MonthRepaid {
  /** "YYYY-MM" */
  ym: string;
  repaid: number;
}

export interface Momentum {
  currency: string;
  /** Last 12 months, oldest first, including months with nothing paid. */
  months: MonthRepaid[];
  thisMonth: number;
  /** Consecutive months with at least one repayment, ending this month (or last month if nothing yet this month). */
  streak: number;
  /** Average paid per month over the last three months. */
  monthlyPace: number;
  remaining: number;
  /** Months until debt-free at the current pace; null when the pace is zero. */
  monthsLeft: number | null;
  /** "YYYY-MM" of the projected last payment; null when the pace is zero. */
  freedomYm: string | null;
}

export function shiftYm(ym: string, delta: number): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function computeMomentum(
  currency: string,
  repaidByMonth: Map<string, number>,
  remaining: number,
  currentYm: string
): Momentum {
  const months: MonthRepaid[] = [];
  for (let i = 11; i >= 0; i--) {
    const ym = shiftYm(currentYm, -i);
    months.push({ ym, repaid: repaidByMonth.get(ym) ?? 0 });
  }
  const thisMonth = repaidByMonth.get(currentYm) ?? 0;

  // The current month isn't over, so an empty current month doesn't break the streak yet.
  let cursor = thisMonth > 0 ? currentYm : shiftYm(currentYm, -1);
  let streak = 0;
  while ((repaidByMonth.get(cursor) ?? 0) > 0) {
    streak++;
    cursor = shiftYm(cursor, -1);
  }

  const paceEnd = thisMonth > 0 ? currentYm : shiftYm(currentYm, -1);
  let paceSum = 0;
  for (let i = 0; i < 3; i++) paceSum += repaidByMonth.get(shiftYm(paceEnd, -i)) ?? 0;
  const monthlyPace = Math.round(paceSum / 3);

  let monthsLeft: number | null = null;
  let freedomYm: string | null = null;
  if (remaining <= 0) {
    monthsLeft = 0;
    freedomYm = currentYm;
  } else if (monthlyPace > 0) {
    monthsLeft = Math.ceil(remaining / monthlyPace);
    // If nothing was paid yet this month, this month is the first of the remaining ones.
    freedomYm = shiftYm(currentYm, thisMonth > 0 ? monthsLeft : monthsLeft - 1);
  }

  return { currency, months, thisMonth, streak, monthlyPace, remaining, monthsLeft, freedomYm };
}

export const ARABIC_MONTH_NAMES = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

export function fmtYm(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return `${ARABIC_MONTH_NAMES[m - 1]} ${y}`;
}
