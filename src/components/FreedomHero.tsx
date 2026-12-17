"use client";

import { useState } from "react";
import type { OverallDebtSummary } from "@/lib/types";
import type { Momentum } from "@/lib/momentum";
import { fmtYm } from "@/lib/momentum";
import { calculateMilestones, MOTIVATIONAL_QUOTES } from "@/lib/motivation";
import { currencyName, fmtMoneyShort, monthsAr } from "@/lib/ui";

const MILESTONES = [25, 50, 75, 100];

/**
 * The dashboard's centrepiece. The debt is drawn as 100 stones; every 1% repaid
 * lifts one. Stones lifted this month glow brighter, so even a small payment shows.
 */
export default function FreedomHero({
  summaries,
  momentum,
  onPay,
}: {
  summaries: OverallDebtSummary[];
  momentum: Momentum[];
  onPay: () => void;
}) {
  const active = summaries.filter((s) => s.total_debt_original > 0);
  const [currency, setCurrency] = useState(
    active.find((s) => s.total_remaining > 0)?.currency ?? active[0]?.currency ?? "EGP"
  );
  const [quoteIdx, setQuoteIdx] = useState(() => new Date().getDate() % MOTIVATIONAL_QUOTES.length);
  const [hovered, setHovered] = useState<number | null>(null);

  const s = active.find((x) => x.currency === currency) ?? active[0];
  const quote = MOTIVATIONAL_QUOTES[quoteIdx % MOTIVATIONAL_QUOTES.length];

  if (!s) {
    return (
      <section className="rounded-[2rem] bg-ink-900 text-white p-8 sm:p-10">
        <div className="text-5xl">👑</div>
        <h2 className="font-display text-4xl mt-4">لا ديون عليك</h2>
        <p className="text-ink-300 mt-2 max-w-prose">
          لم تسجّل أي دين بعد. أضف الأشخاص الذين تدين لهم من صفحة الأمانات لتبدأ رحلة السداد.
        </p>
      </section>
    );
  }

  const m = momentum.find((x) => x.currency === s.currency);
  const milestone = calculateMilestones(s.total_debt_original, s.total_repaid, s.currency);
  const exact = (s.total_repaid / s.total_debt_original) * 100;
  const lifted = Math.min(100, Math.floor(exact));
  const thisMonth = m?.thisMonth ?? 0;
  const liftedBefore = Math.min(
    lifted,
    Math.floor(((s.total_repaid - thisMonth) / s.total_debt_original) * 100)
  );
  const stoneValue = s.total_debt_original / 100;
  const done = s.total_remaining <= 0;

  return (
    <section
      aria-label="رحلة السداد"
      className="relative overflow-hidden rounded-[2rem] bg-ink-900 text-white"
    >
      {/* Dawn glow behind the stones: brighter as more debt is paid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 end-[-10%] size-[34rem] rounded-full blur-3xl"
        style={{
          background: "radial-gradient(circle, rgb(255 182 39 / 0.55), rgb(116 72 245 / 0.25) 55%, transparent 70%)",
          opacity: 0.25 + (lifted / 100) * 0.6,
        }}
      />

      <div className="relative p-6 sm:p-9">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <span className="chip bg-white/10 text-sun-200 text-sm py-1 px-3">
            <span aria-hidden="true">{milestone.levelBadge}</span>
            {milestone.levelTitle}
          </span>
          {active.length > 1 && (
            <div className="flex rounded-full bg-white/10 p-1 text-sm" role="tablist" aria-label="العملة">
              {active.map((x) => (
                <button
                  key={x.currency}
                  role="tab"
                  aria-selected={x.currency === s.currency}
                  onClick={() => setCurrency(x.currency)}
                  className={`rounded-full px-3.5 py-1 cursor-pointer transition ${
                    x.currency === s.currency ? "bg-white text-ink-900 font-bold" : "text-ink-300 hover:text-white"
                  }`}
                >
                  {currencyName(x.currency)}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-7 grid gap-8 lg:grid-cols-[1fr_auto] items-center">
          {/* Headline */}
          <div>
            <h2 className="sr-only">ما سددته من ديونك</h2>
            <div className="flex items-baseline gap-3">
              <span className="font-display text-[5.5rem] sm:text-[7rem] leading-[0.85] text-sun-400 num">
                {lifted}
              </span>
              <span className="font-display text-3xl text-ink-400">/ 100</span>
            </div>
            <p className="font-display text-2xl sm:text-3xl mt-3 leading-snug">
              {done ? "رفعت كل الأحجار. أنت حر." : "حجر رفعته عن كتفك"}
            </p>
            <p className="text-ink-300 mt-3 max-w-md leading-relaxed">
              سددت <b className="text-white num">{fmtMoneyShort(s.total_repaid, s.currency)}</b> من أصل{" "}
              <span className="num">{fmtMoneyShort(s.total_debt_original, s.currency)}</span>. باقي{" "}
              <b className="text-sun-300 num">{fmtMoneyShort(s.total_remaining, s.currency)}</b>
              {s.active_debts_count > 1 && <> على {s.active_debts_count === 2 ? "حسابين" : `${s.active_debts_count} حسابات`}</>}.
            </p>
            {!done && (
              <button type="button" onClick={onPay} className="btn-sun mt-6 text-lg px-6 py-3">
                سجّل دفعة سداد
              </button>
            )}
          </div>

          {/* The stones */}
          <div className="w-full max-w-[22rem] lg:w-[22rem] justify-self-center">
            <div
              className="grid grid-cols-10 gap-1.5"
              role="img"
              aria-label={`${lifted} من 100 حجر مرفوع`}
              onMouseLeave={() => setHovered(null)}
            >
              {Array.from({ length: 100 }, (_, i) => {
                const n = i + 1;
                const isLifted = n <= lifted;
                const isNew = isLifted && n > liftedBefore;
                const isMilestone = MILESTONES.includes(n);
                return (
                  <span
                    key={n}
                    onMouseEnter={() => setHovered(n)}
                    className={`relative aspect-square rounded-[30%] transition-transform hover:scale-125 ${
                      isNew
                        ? "bg-sun-300 shadow-[0_0_12px_rgb(255_201_74/0.9)] animate-pop"
                        : isLifted
                          ? "bg-sun-500"
                          : "bg-ink-800 ring-1 ring-inset ring-ink-700"
                    }`}
                    style={isNew ? { animationDelay: `${300 + (n - liftedBefore) * 70}ms` } : undefined}
                  >
                    {isMilestone && !isLifted && (
                      <span className="absolute inset-[30%] rounded-full bg-ink-500" aria-hidden="true" />
                    )}
                  </span>
                );
              })}
            </div>
            <p className="text-xs text-ink-400 mt-3 min-h-[1.25rem] num">
              {hovered
                ? hovered <= lifted
                  ? `الحجر ${hovered}: مرفوع ✓`
                  : `الحجر ${hovered}: يرتفع عندما يصل ما سددته إلى ${fmtMoneyShort(stoneValue * hovered, s.currency)}`
                : `كل حجر = ${fmtMoneyShort(stoneValue, s.currency)}${
                    lifted > liftedBefore ? `، والمضيئة رفعتها هذا الشهر` : ""
                  }`}
            </p>
          </div>
        </div>

        {/* Momentum strip */}
        {!done && (
          <dl className="mt-9 grid grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden rounded-3xl bg-white/10">
            <Stat
              label={`المحطة القادمة: ${milestone.nextMilestonePercent}%`}
              value={fmtMoneyShort(milestone.remainingToNextMilestone, s.currency)}
              hint="وتصل إليها"
            />
            <Stat
              label="هذا الشهر"
              value={thisMonth > 0 ? fmtMoneyShort(thisMonth, s.currency) : "لم تسدد بعد"}
              hint={thisMonth > 0 ? "سددتها هذا الشهر" : "حتى مبلغ صغير يحافظ على السلسلة"}
              highlight={thisMonth > 0}
            />
            <Stat
              label="السلسلة"
              value={m && m.streak > 0 ? `🔥 ${monthsAr(m.streak)}` : "ابدأ اليوم"}
              hint={m && m.streak > 0 ? "متتالية وأنت تسدد" : "كل شهر تسدد فيه يزيدها"}
            />
            <Stat
              label="يوم الحرية"
              value={m?.freedomYm ? fmtYm(m.freedomYm) : "سدد لنحسبه"}
              hint={
                m?.monthlyPace
                  ? `بنفس سرعتك: ${fmtMoneyShort(m.monthlyPace, s.currency)} في الشهر`
                  : "نحسبه من متوسط آخر 3 شهور"
              }
            />
          </dl>
        )}

        {/* Words for the road */}
        <figure className="mt-7 flex items-start gap-4 border-t border-white/10 pt-6">
          <blockquote className="flex-1 text-lg sm:text-xl leading-relaxed text-ink-100">
            {quote.text}
            {quote.source && (
              <figcaption className="text-xs text-ink-400 mt-2">{quote.source}</figcaption>
            )}
          </blockquote>
          <button
            type="button"
            onClick={() => setQuoteIdx((i) => i + 1)}
            className="shrink-0 rounded-full border border-white/15 px-3 py-1.5 text-sm text-ink-300 hover:text-white hover:border-white/30 cursor-pointer"
          >
            كلمة أخرى
          </button>
        </figure>
      </div>
    </section>
  );
}

function Stat({
  label,
  value,
  hint,
  highlight,
}: {
  label: string;
  value: string;
  hint: string;
  highlight?: boolean;
}) {
  return (
    <div className="bg-ink-900/80 p-4 sm:p-5">
      <dt className="text-xs text-ink-400">{label}</dt>
      <dd className={`text-lg sm:text-xl font-semibold mt-1 num ${highlight ? "text-mint-300" : "text-white"}`}>
        {value}
      </dd>
      <dd className="text-xs text-ink-400 mt-0.5">{hint}</dd>
    </div>
  );
}
