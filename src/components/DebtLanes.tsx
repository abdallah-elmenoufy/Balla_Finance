"use client";

import Link from "next/link";
import type { PersonDebtSummary } from "@/lib/types";
import { fmtMoneyShort } from "@/lib/ui";

/**
 * Who you owe, one lane per person. The smallest open debt is pulled out as the
 * "closest win": closing a whole account is the quickest morale boost there is.
 */
export default function DebtLanes({
  debts,
  onPay,
}: {
  debts: PersonDebtSummary[];
  onPay: (personId: number, name: string, remaining: number, currency: string) => void;
}) {
  const open = debts.filter((d) => d.total_debt_original > 0 && !d.is_settled);
  const settled = debts.filter((d) => d.is_settled);
  if (open.length === 0 && settled.length === 0) return null;

  // Closest win: least left to pay, within the most common currency so amounts compare fairly.
  const closest = [...open].sort((a, b) => a.remaining - b.remaining).find((d) => d.currency === "EGP") ?? open[0];
  const rest = open.filter((d) => d !== closest);

  return (
    <section aria-labelledby="lanes-title" className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 id="lanes-title" className="font-display text-2xl text-ink-900">
            من تسدد له
          </h2>
          <p className="text-sm text-ink-500">
            {open.length > 0 ? `${open.length} حسابات مفتوحة` : "كل الحسابات مقفولة"}
            {settled.length > 0 && `، و${settled.length} قفلتها بالكامل`}
          </p>
        </div>
        <Link href="/people" className="text-sm font-semibold text-ink-600 hover:text-ink-900">
          كل الأمانات ←
        </Link>
      </div>

      {closest && (
        <div className="rounded-3xl bg-sun-100 border border-sun-200 p-5 sm:p-6 flex flex-wrap items-center gap-5">
          <div className="flex-1 min-w-56">
            <div className="text-sm font-semibold text-sun-800">أقرب انتصار</div>
            <div className="font-display text-2xl text-ink-900 mt-1" dir="auto">
              {closest.name}
            </div>
            <p className="text-ink-700 mt-1">
              باقي <b className="num">{fmtMoneyShort(closest.remaining, closest.currency)}</b> وتقفل حسابه بالكامل.
            </p>
            <Bar progress={closest.progress} tone="sun" />
          </div>
          <button
            type="button"
            onClick={() => onPay(closest.person_id, closest.name, closest.remaining, closest.currency)}
            className="btn"
          >
            سدد لـ {closest.name}
          </button>
        </div>
      )}

      {rest.length > 0 && (
        <ul className="card divide-y divide-ink-100">
          {rest.map((d) => (
            <li key={d.person_id} className="flex flex-wrap items-center gap-x-5 gap-y-2 p-4 sm:px-6">
              <div className="flex-1 min-w-48">
                <div className="flex items-baseline justify-between gap-3">
                  <Link href={`/people/${d.person_id}`} className="font-semibold text-ink-900 hover:underline" dir="auto">
                    {d.name}
                  </Link>
                  <span className="text-sm text-ink-500 num">{d.progress}%</span>
                </div>
                <Bar progress={d.progress} tone="mint" />
              </div>
              <div className="text-end min-w-28">
                <div className="font-semibold num">{fmtMoneyShort(d.remaining, d.currency)}</div>
                <div className="text-xs text-ink-500 num">من {fmtMoneyShort(d.total_debt_original, d.currency)}</div>
              </div>
              <button
                type="button"
                onClick={() => onPay(d.person_id, d.name, d.remaining, d.currency)}
                className="btn-secondary text-sm py-2"
              >
                سدد دفعة
              </button>
            </li>
          ))}
        </ul>
      )}

      {settled.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-ink-500">قفلتها بالكامل:</span>
          {settled.map((d) => (
            <Link
              key={d.person_id}
              href={`/people/${d.person_id}`}
              className="chip bg-mint-100 text-mint-800 py-1 px-3 text-sm"
              dir="auto"
            >
              ✓ {d.name}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

function Bar({ progress, tone }: { progress: number; tone: "sun" | "mint" }) {
  return (
    <div
      className={`mt-3 h-2 rounded-full overflow-hidden ${tone === "sun" ? "bg-white/70" : "bg-ink-100"}`}
      role="progressbar"
      aria-valuenow={progress}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full ${tone === "sun" ? "bg-sun-500" : "bg-mint-500"}`}
        style={{ width: `${Math.max(progress, 2)}%` }}
      />
    </div>
  );
}
