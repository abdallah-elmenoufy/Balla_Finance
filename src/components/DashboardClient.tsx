"use client";

import Link from "next/link";
import { useState } from "react";
import type {
  AccountWithBalance,
  AnalyticsData,
  Category,
  CreditCardStatus,
  Currency,
  OverallDebtSummary,
  Person,
  PersonDebtSummary,
  PersonReceivableSummary,
} from "@/lib/types";
import type { DueInstallment } from "@/lib/queries";
import type { Momentum } from "@/lib/momentum";
import { fmtMoneyShort } from "@/lib/ui";
import QuickActionToolbar, { type QuickPayTarget } from "./QuickActionToolbar";
import FreedomHero from "./FreedomHero";
import DebtLanes from "./DebtLanes";
import AnalyticsCharts from "./AnalyticsCharts";
import CelebrationToast from "./CelebrationToast";

type Due = {
  key: string;
  date: string;
  daysLeft: number;
  title: string;
  sub: string;
  amount: number;
  currency: string;
  href: string;
  card?: CreditCardStatus;
};

export default function DashboardClient({
  overallDebts,
  personDebts,
  momentum,
  receivables,
  creditCards,
  dues,
  today,
  liquid,
  accounts,
  people,
  categories,
  currencies,
  dataByPeriod,
}: {
  overallDebts: OverallDebtSummary[];
  personDebts: PersonDebtSummary[];
  momentum: Momentum[];
  receivables: PersonReceivableSummary[];
  creditCards: CreditCardStatus[];
  dues: DueInstallment[];
  today: string;
  liquid: { currency: string; total: number; count: number }[];
  accounts: AccountWithBalance[];
  people: Person[];
  categories: Category[];
  currencies: Currency[];
  dataByPeriod: { week: AnalyticsData; month: AnalyticsData; year: AnalyticsData; all: AnalyticsData };
}) {
  const [trigger, setTrigger] = useState<QuickPayTarget | null>(null);

  const payPerson = (id: number, name: string, amount: number, currency: string) =>
    setTrigger({ type: "person", id, name, amount, currency });

  // Everything with a date on it in the next month, soonest first.
  const dayMs = 24 * 3600 * 1000;
  const upcoming: Due[] = [
    ...creditCards
      .filter((c) => c.status !== "paid" && c.owed_amount > 0)
      .map((c) => ({
        key: `c${c.id}`,
        date: c.next_due_date,
        daysLeft: c.days_left,
        title: c.name,
        sub: "بطاقة ائتمان",
        amount: c.owed_amount,
        currency: c.currency,
        href: `/accounts/${c.id}`,
        card: c,
      })),
    ...dues.map((d) => ({
      key: `i${d.id}`,
      date: d.due_date,
      daysLeft: Math.round((Date.parse(d.due_date) - Date.parse(today)) / dayMs),
      title: d.plan_description,
      sub: `القسط ${d.seq} مع ${d.account_name}`,
      amount: d.amount,
      currency: d.currency,
      href: `/bnpl/${d.plan_id}`,
    })),
  ].sort((a, b) => a.daysLeft - b.daysLeft);

  const openReceivables = receivables.filter((r) => r.remaining > 0);

  return (
    <div className="space-y-10">
      <CelebrationToast />

      <FreedomHero
        summaries={overallDebts}
        momentum={momentum}
        onPay={() => setTrigger({ type: "debt", id: 0, name: "" })}
      />

      <QuickActionToolbar
        accounts={accounts}
        people={people}
        personDebts={personDebts}
        receivables={receivables}
        creditCards={creditCards}
        categories={categories}
        currencies={currencies}
        externalTrigger={trigger}
      />

      <div className="grid gap-10 lg:grid-cols-[1.35fr_1fr] items-start">
        <DebtLanes debts={personDebts} onPay={payPerson} />

        <div className="space-y-6">
          {/* Dated obligations so nothing slips into a late fee */}
          <section aria-labelledby="due-title" className="card p-5 sm:p-6">
            <h2 id="due-title" className="font-display text-xl text-ink-900">
              مواعيد قريبة
            </h2>
            {upcoming.length === 0 ? (
              <p className="text-sm text-ink-500 mt-2">لا أقساط ولا بطاقات مستحقة خلال الشهر القادم.</p>
            ) : (
              <ul className="mt-3 space-y-1">
                {upcoming.map((u) => {
                  const late = u.daysLeft < 0;
                  const close = !late && u.daysLeft <= 5;
                  return (
                    <li key={u.key} className="flex items-center gap-3 rounded-2xl p-2 -mx-2 hover:bg-ink-50">
                      <span
                        className={`grid place-items-center size-12 shrink-0 rounded-2xl text-center leading-none ${
                          late ? "bg-red-100 text-red-700" : close ? "bg-sun-100 text-sun-800" : "bg-ink-100 text-ink-600"
                        }`}
                      >
                        <span>
                          <span className="block text-base font-bold num">{Math.abs(u.daysLeft)}</span>
                          <span className="block text-[10px] mt-0.5">{late ? "متأخر" : "يوم"}</span>
                        </span>
                      </span>
                      <Link href={u.href} className="flex-1 min-w-0">
                        <span className="block font-semibold truncate" dir="auto">
                          {u.title}
                        </span>
                        <span className="block text-xs text-ink-500 truncate">{u.sub}</span>
                      </Link>
                      <span className="text-end">
                        <span className={`block font-semibold num ${late ? "text-red-700" : ""}`}>
                          {fmtMoneyShort(u.amount, u.currency)}
                        </span>
                        {u.card && (
                          <button
                            type="button"
                            onClick={() =>
                              setTrigger({ type: "card", id: u.card!.id, name: u.card!.name, amount: u.card!.owed_amount })
                            }
                            className="text-xs font-semibold text-ink-600 hover:text-ink-900 underline underline-offset-2 cursor-pointer"
                          >
                            سدد البطاقة
                          </button>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* What you have to work with */}
          <section aria-labelledby="money-title" className="card p-5 sm:p-6">
            <h2 id="money-title" className="font-display text-xl text-ink-900">
              معك الآن
            </h2>
            <div className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
              {liquid.map((l) => (
                <div key={l.currency}>
                  <div className="text-2xl font-semibold num text-ink-900">{fmtMoneyShort(l.total, l.currency)}</div>
                  <div className="text-xs text-ink-500">نقدي وبنوك ومحافظ ({l.count})</div>
                </div>
              ))}
            </div>

            {openReceivables.length > 0 && (
              <div className="mt-5 border-t border-ink-100 pt-4">
                <h3 className="text-sm font-semibold text-ink-700">فلوس ليك برة</h3>
                <ul className="mt-2 space-y-2">
                  {openReceivables.map((r) => (
                    <li key={r.person_id} className="flex items-center gap-3">
                      <Link href={`/people/${r.person_id}`} className="flex-1 truncate hover:underline" dir="auto">
                        {r.name}
                      </Link>
                      <span className="font-semibold num text-teal-700">{fmtMoneyShort(r.remaining, r.currency)}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setTrigger({ type: "collect", id: r.person_id, name: r.name, amount: r.remaining, currency: r.currency })
                        }
                        className="text-xs font-semibold text-ink-600 hover:text-ink-900 underline underline-offset-2 cursor-pointer"
                      >
                        تحصيل
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <Link href="/accounts" className="mt-4 inline-block text-sm font-semibold text-ink-600 hover:text-ink-900">
              كل الحسابات ←
            </Link>
          </section>
        </div>
      </div>

      <AnalyticsCharts dataByPeriod={dataByPeriod} />
    </div>
  );
}
