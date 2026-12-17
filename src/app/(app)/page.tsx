import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import {
  getAccounts,
  getAnalyticsData,
  getCategories,
  getCreditCardsStatus,
  getCurrencies,
  getOverallDebtSummaries,
  getPeople,
  getPersonDebtSummaries,
  getPersonReceivableSummaries,
  getRepaymentMomentum,
  getTxns,
  upcomingInstallments,
} from "@/lib/queries";
import { todayISO } from "@/lib/money";
import DashboardClient from "@/components/DashboardClient";
import TxnTable from "@/components/TxnTable";

export const dynamic = "force-dynamic";

const LIQUID = new Set(["cash", "bank", "mobile_wallet", "debit_card"]);

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "صباح الخير";
  if (h < 18) return "نهارك سعيد";
  return "مساء الخير";
}

export default async function DashboardPage() {
  await requireAuth();
  const accounts = getAccounts();
  const today = todayISO();

  const liquidMap = new Map<string, { currency: string; total: number; count: number }>();
  for (const a of accounts.filter((a) => LIQUID.has(a.type))) {
    const e = liquidMap.get(a.currency) ?? { currency: a.currency, total: 0, count: 0 };
    e.total += a.balance;
    e.count += 1;
    liquidMap.set(a.currency, e);
  }

  const dataByPeriod = {
    week: getAnalyticsData("week", "EGP"),
    month: getAnalyticsData("month", "EGP"),
    year: getAnalyticsData("year", "EGP"),
    all: getAnalyticsData("all", "EGP"),
  };
  const recentTxns = getTxns({}, 6);

  return (
    <div className="space-y-10">
      <header className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <p className="text-ink-500">{greeting()}</p>
          <h1 className="page-title">خطوة جديدة اليوم</h1>
        </div>
      </header>

      <DashboardClient
        overallDebts={getOverallDebtSummaries()}
        personDebts={getPersonDebtSummaries()}
        momentum={getRepaymentMomentum(today)}
        receivables={getPersonReceivableSummaries()}
        creditCards={getCreditCardsStatus()}
        dues={upcomingInstallments(30)}
        today={today}
        liquid={[...liquidMap.values()]}
        accounts={accounts}
        people={getPeople()}
        categories={getCategories()}
        currencies={getCurrencies()}
        dataByPeriod={dataByPeriod}
      />

      <section aria-labelledby="recent-title" className="space-y-3">
        <div className="flex items-end justify-between">
          <h2 id="recent-title" className="font-display text-2xl text-ink-900">
            آخر العمليات
          </h2>
          <Link href="/transactions" className="text-sm font-semibold text-ink-600 hover:text-ink-900">
            كل العمليات ←
          </Link>
        </div>
        <div className="card p-2 sm:p-4">
          <TxnTable txns={recentTxns} showActions={true} />
        </div>
      </section>
    </div>
  );
}
