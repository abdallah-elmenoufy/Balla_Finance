/** Display helpers shared by the redesigned screens. */

const CURRENCY_LABEL: Record<string, string> = {
  EGP: "ج.م",
  USD: "$",
  EUR: "€",
  GBP: "£",
  SAR: "ر.س",
  AED: "د.إ",
};

export function currencyLabel(code: string): string {
  return CURRENCY_LABEL[code] ?? code;
}

/** Whole-unit amount without decimals, for headline numbers. */
export function fmtWhole(minor: number, decimals = 2): string {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(
    Math.round(minor / 10 ** decimals)
  );
}

export function fmtMoneyShort(minor: number, code: string): string {
  return `${fmtWhole(minor)} ${currencyLabel(code)}`;
}

export function currencyName(code: string): string {
  if (code === "EGP") return "بالجنيه";
  if (code === "USD") return "بالدولار";
  return code;
}

/** Arabic plural for months: شهر / شهرين / ٣ شهور / ١١ شهراً */
export function monthsAr(n: number): string {
  if (n === 1) return "شهر واحد";
  if (n === 2) return "شهرين";
  if (n >= 3 && n <= 10) return `${n} شهور`;
  return `${n} شهراً`;
}
