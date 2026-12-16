/**
 * Parses a user-typed amount into integer minor units (piastres / cents).
 * Works on the decimal string itself, so "1.005" rounds to 101 and not 100
 * as float multiplication would. Accepts Arabic-Indic digits, the Arabic
 * decimal separator (٫) and thousands separators (, ٬ and spaces).
 */
export function toMinor(input: string | number, decimals = 2): number {
  let s: string;
  if (typeof input === "number") {
    if (!isFinite(input)) throw new Error(`Invalid amount: ${input}`);
    s = input.toFixed(Math.min(decimals + 6, 20));
  } else {
    s = String(input)
      .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
      .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
      .replace(/٫/g, ".")
      .replace(/[,٬\s\u00a0]/g, "");
  }
  const m = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(s);
  if (!m || (m[2] === "" && !m[3])) throw new Error(`Invalid amount: ${input}`);
  const sign = m[1] === "-" ? -1 : 1;
  const frac = (m[3] ?? "").padEnd(decimals + 1, "0");
  let minor = Number(m[2] || "0") * 10 ** decimals + Number(frac.slice(0, decimals) || "0");
  if (Number(frac[decimals]) >= 5) minor += 1;
  if (!Number.isSafeInteger(minor)) throw new Error(`Invalid amount: ${input}`);
  return sign * minor || 0;
}

export function fmtMoney(minor: number, code: string, decimals = 2): string {
  const v = minor / 10 ** decimals;
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(v);
  return `${formatted} ${code}`;
}

export function fmtNumber(minor: number, decimals = 2): string {
  const v = minor / 10 ** decimals;
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(v);
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function fmtDate(iso: string): string {
  return iso;
}

export function addMonths(isoDate: string, months: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const date = new Date(y, m - 1 + months, 1);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(d, lastDay));
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}
