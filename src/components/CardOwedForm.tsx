"use client";

import { useState, useTransition } from "react";
import { updateCardOwed } from "@/app/actions/accounts";
import { todayISO } from "@/lib/money";

/**
 * Type the total you owe on a card right now; the app works out the movement
 * since the last figure. No need to enter each purchase.
 */
export default function CardOwedForm({
  cardId,
  currency,
  compact = false,
}: {
  cardId: number;
  currency: string;
  compact?: boolean;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  return (
    <form
      action={(fd) => {
        setError(null);
        setDone(false);
        start(async () => {
          try {
            await updateCardOwed(cardId, fd);
            setDone(true);
          } catch (e) {
            setError((e as Error).message);
          }
        });
      }}
      className={`grid gap-2 ${compact ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-3"}`}
    >
      <div>
        <label className="label">إجمالي المبلغ المستحق عليك الآن ({currency})</label>
        <input
          name="owed"
          inputMode="decimal"
          required
          className="input text-lg font-bold font-mono"
          placeholder="30000"
        />
      </div>
      <div>
        <label className="label">بتاريخ</label>
        <input name="date" type="date" defaultValue={todayISO()} className="input" />
      </div>
      <div>
        <label className="label">ملاحظة (اختياري)</label>
        <input name="notes" className="input" placeholder="مثلاً: من تطبيق البنك" />
      </div>
      <div className={compact ? "" : "sm:col-span-3"}>
        <button disabled={pending} className="btn text-sm py-2 px-4 rounded-xl font-bold">
          {pending ? "جاري الحفظ..." : "💾 حفظ المبلغ المستحق"}
        </button>
        <span className="helper-text block mt-1">
          اكتب الإجمالي من تطبيق البنك أو الكشف، والتطبيق يحسب الفرق (مصروفات جديدة أو سداد) تلقائياً بدون إدخال كل عملية.
        </span>
        {done && <span className="text-xs text-emerald-700 font-bold">✓ تم التحديث</span>}
        {error && <span className="text-xs text-red-600 font-bold">{error}</span>}
      </div>
    </form>
  );
}
