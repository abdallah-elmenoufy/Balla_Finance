"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { REPAYMENT_CELEBRATION_MESSAGES } from "@/lib/motivation";
import { fmtMoney } from "@/lib/money";

export default function CelebrationToast() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState("");
  const [amountStr, setAmountStr] = useState<string | null>(null);

  const celebrate = searchParams.get("celebrate");
  const amount = searchParams.get("amount");
  const currency = searchParams.get("currency") || "EGP";
  const personAmount = searchParams.get("person_amount");
  const personCurrency = searchParams.get("person_currency");

  useEffect(() => {
    if (celebrate) {
      if (celebrate === "debt_repaid") {
        const rand =
          REPAYMENT_CELEBRATION_MESSAGES[
            Math.floor(Math.random() * REPAYMENT_CELEBRATION_MESSAGES.length)
          ];
        setMessage(rand);
      } else if (celebrate === "card_paid") {
        setMessage("تم سداد البطاقة بنجاح! تجنبت الفوائد وغرامات التأخير، استمر في الانضباط 💳✨");
      } else if (celebrate === "receivable_collected") {
        setMessage("الحمد لله! تم تحصيل واسترداد المبلغ المستحق بنجاح وأضيف لرصيدك المتاح 💼💰✨");
      }
      if (amount) {
        if (personCurrency && personAmount && personCurrency !== currency) {
          setAmountStr(
            `${fmtMoney(Number(amount), currency)} ➔ تم خصم ${fmtMoney(Number(personAmount), personCurrency)} من الدين 💱`
          );
        } else {
          setAmountStr(fmtMoney(Number(amount), currency));
        }
      }
      setVisible(true);

      const timer = setTimeout(() => {
        handleDismiss();
      }, 7000);
      return () => clearTimeout(timer);
    }
  }, [celebrate, amount, currency, personAmount, personCurrency]);

  function handleDismiss() {
    setVisible(false);
    // Remove query params cleanly without reload
    const params = new URLSearchParams(searchParams.toString());
    params.delete("celebrate");
    params.delete("amount");
    params.delete("currency");
    params.delete("person_amount");
    params.delete("person_currency");
    const nextQuery = params.toString();
    router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, { scroll: false });
  }

  if (!visible) return null;

  const isDebt = celebrate === "debt_repaid";
  const colors = ["#ffb627", "#ffdd85", "#27c495", "#9071fc", "#ffffff"];

  return (
    <>
      {/* One burst of confetti for paying a debt: the app's loudest moment, on purpose */}
      {isDebt && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
          {Array.from({ length: 70 }, (_, i) => (
            <span
              key={i}
              className="absolute top-0 block rounded-[2px]"
              style={{
                insetInlineStart: `${(i * 37) % 100}%`,
                width: 6 + (i % 4) * 2,
                height: 10 + (i % 3) * 4,
                background: colors[i % colors.length],
                animation: `confetti-fall ${2.2 + (i % 7) * 0.25}s cubic-bezier(0.25, 0.6, 0.4, 1) ${(i % 10) * 0.06}s both`,
                ["--drift" as string]: `${((i * 53) % 120) - 60}px`,
              }}
            />
          ))}
        </div>
      )}
      <div role="status" className="fixed top-5 inset-x-4 max-w-lg mx-auto z-50 animate-rise">
        <div className="bg-ink-900 text-white p-5 rounded-3xl shadow-2xl ring-1 ring-white/10 flex items-start gap-4">
          <div className="grid place-items-center size-12 shrink-0 rounded-2xl bg-sun-400 text-2xl animate-pop">
            {celebrate === "receivable_collected" ? "📥" : celebrate === "card_paid" ? "💳" : "🎉"}
          </div>
          <div className="flex-1">
            <div className="font-display text-xl">
              {celebrate === "receivable_collected"
                ? "وصلتك فلوسك"
                : celebrate === "card_paid"
                  ? "البطاقة اتسددت"
                  : "حجر جديد اترفع"}
            </div>
            {amountStr && <div className="text-sun-300 font-semibold num mt-0.5">{amountStr}</div>}
            <p className="text-sm text-ink-300 mt-1.5 leading-relaxed">{message}</p>
          </div>
          <button
            onClick={handleDismiss}
            className="text-ink-400 hover:text-white p-1 rounded-lg text-lg cursor-pointer"
            aria-label="إغلاق"
          >
            ✕
          </button>
        </div>
      </div>
    </>
  );
}
