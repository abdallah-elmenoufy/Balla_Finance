"use client";

import { useState } from "react";
import type { AccountWithBalance } from "@/lib/types";
import type { MonthlyInstallmentGroup } from "@/lib/queries";
import { fmtMoney, todayISO } from "@/lib/money";
import { payInstallment } from "@/app/actions/bnpl";

export default function BnplMonthlySchedule({
  schedule,
  fundingAccounts,
}: {
  schedule: MonthlyInstallmentGroup[];
  fundingAccounts: AccountWithBalance[];
}) {
  const today = todayISO();
  const currentMonthKey = today.slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    // Default to current month if in schedule, or the first upcoming month with pending installments
    const hasCurrent = schedule.find((s) => s.month === currentMonthKey);
    if (hasCurrent) return currentMonthKey;
    const firstPending = schedule.find((s) => s.hasPending);
    return firstPending ? firstPending.month : schedule[0]?.month ?? "";
  });

  const activeGroup = schedule.find((s) => s.month === selectedMonth) || schedule[0];

  if (!schedule || schedule.length === 0) {
    return (
      <div className="card p-6 text-center text-sm text-ink-500 bg-ink-50">
        لا توجد أقساط مسجلة حالياً.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Month Pill Navigation */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
        {schedule.map((group) => {
          const isCurrent = group.month === currentMonthKey;
          const isSelected = group.month === selectedMonth;
          const hasPending = group.hasPending;
          return (
            <button
              key={group.month}
              type="button"
              onClick={() => setSelectedMonth(group.month)}
              className={`px-4 py-2 rounded-2xl border text-sm font-bold whitespace-nowrap cursor-pointer transition-all flex items-center gap-2 shadow-2xs ${
                isSelected
                  ? "bg-dusk-900 text-white border-dusk-900 shadow-sm"
                  : isCurrent
                    ? "bg-dusk-50 text-dusk-950 border-dusk-300 hover:bg-dusk-100"
                    : "bg-white text-ink-700 border-ink-200 hover:bg-ink-50 hover:border-dusk-300"
              }`}
            >
              <span>{group.label}</span>
              {hasPending ? (
                <span
                  className={`text-xs px-2 py-0.5 rounded-full num ${
                    isSelected ? "bg-dusk-800 text-dusk-100" : "bg-dusk-200 text-dusk-900"
                  }`}
                >
                  {fmtDue(group)}
                </span>
              ) : (
                <span className="text-xs text-mint-600 font-bold">✓ خالص</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Month Details Card */}
      {activeGroup && (
        <div className="card p-5 sm:p-6 border-dusk-200 bg-white space-y-4 shadow-sm">
          <div className="flex items-center justify-between flex-wrap gap-2 border-b border-ink-100 pb-3">
            <div>
              <div className="text-xs font-bold text-dusk-700 uppercase tracking-wider">
                متابعة جدول الأقساط الشهرية
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-ink-900 mt-0.5">
                📅 أقساط شهر {activeGroup.label}
              </h3>
            </div>
            <div className="text-end">
              <div className="text-sm font-bold text-ink-500">مجموع المستحق هذا الشهر:</div>
              <div className="text-xl sm:text-2xl font-black text-dusk-900 num">
                {fmtDue(activeGroup)}
              </div>
            </div>
          </div>

          {/* List of Installments in Selected Month */}
          <div className="space-y-3">
            {activeGroup.installments.map((inst) => {
              const isOverdue = inst.status === "pending" && inst.due_date < today;
              const isDueToday = inst.status === "pending" && inst.due_date === today;
              const isPaid = inst.status === "paid";

              return (
                <div
                  key={inst.id}
                  className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 transition-all ${
                    isPaid
                      ? "border-mint-200 bg-mint-50/30 text-mint-950"
                      : isOverdue
                        ? "border-red-300 bg-red-50/50 text-red-950"
                        : isDueToday
                          ? "border-sun-300 bg-sun-50/60 text-sun-950"
                          : "border-ink-200 bg-white hover:border-dusk-300"
                  }`}
                >
                  <div className="min-w-48 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">🧾</span>
                      <span className="font-bold text-ink-900 text-base" dir="auto">
                        {inst.plan_description}
                      </span>
                      <span className="text-xs bg-ink-100 text-ink-700 px-2 py-0.5 rounded-md font-semibold">
                        قسط #{inst.seq}
                      </span>
                      <span className="text-xs bg-dusk-100 text-dusk-800 px-2 py-0.5 rounded-md font-semibold">
                        {inst.account_name}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-ink-500 mt-1 font-medium">
                      <span>تاريخ الاستحقاق: <b className="num text-ink-700">{inst.due_date}</b></span>
                      {isOverdue && (
                        <span className="text-red-700 font-bold bg-red-100 px-2 py-0.5 rounded-full">
                          ⚠️ متأخر عن موعده!
                        </span>
                      )}
                      {isDueToday && (
                        <span className="text-sun-800 font-bold bg-sun-100 px-2 py-0.5 rounded-full">
                          ⚡ يستحق اليوم!
                        </span>
                      )}
                      {isPaid && (
                        <span className="text-mint-700 font-bold bg-mint-100 px-2 py-0.5 rounded-full">
                          ✓ تم سداده
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-end">
                      <div className="text-lg sm:text-xl font-black text-ink-900 num">
                        {fmtMoney(inst.amount, inst.currency)}
                      </div>
                    </div>

                    {!isPaid && fundingAccounts.length > 0 && (
                      <form action={payInstallment} className="flex items-center gap-1.5">
                        <input type="hidden" name="installment_id" value={inst.id} />
                        <select
                          name="funding_account_id"
                          className="input text-xs py-1.5 px-2 font-semibold w-28 sm:w-36"
                          required
                        >
                          {fundingAccounts.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name} ({a.currency})
                            </option>
                          ))}
                        </select>
                        <button className="btn text-xs py-1.5 px-3 bg-dusk-700 hover:bg-dusk-800 text-white font-bold cursor-pointer whitespace-nowrap shadow-2xs">
                          سداد الآن 💳
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
function fmtDue(group: MonthlyInstallmentGroup): string {
  return group.totals
    .filter((t) => t.totalDue > 0)
    .map((t) => fmtMoney(t.totalDue, t.currency))
    .join(" + ") || fmtMoney(0, group.totals[0]?.currency ?? "EGP");
}
