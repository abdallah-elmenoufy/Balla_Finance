"use client";

import { useActionState } from "react";
import type { AuthState } from "@/app/actions/auth";

export default function PinForm({
  action,
  title,
  subtitle,
  confirmField,
}: {
  action: (prev: AuthState, formData: FormData) => Promise<AuthState>;
  title: string;
  subtitle: string;
  confirmField?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <div className="relative min-h-screen flex items-center justify-center bg-ink-900 px-4 overflow-hidden">
      {/* The same rising sun as the logo, big and quiet behind the form */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[-22rem] size-[44rem] rounded-full blur-2xl"
        style={{ background: "radial-gradient(circle, rgb(255 182 39 / 0.5), rgb(116 72 245 / 0.25) 55%, transparent 70%)" }}
      />
      <form
        action={formAction}
        className="relative bg-white rounded-[2rem] p-8 sm:p-10 w-full max-w-sm shadow-2xl space-y-5 animate-rise"
      >
        <svg viewBox="0 0 40 40" className="size-14 mx-auto" aria-hidden="true">
          <rect width="40" height="40" rx="12" fill="#1b1937" />
          <circle cx="20" cy="25" r="9" fill="#ffb627" />
          <rect x="6" y="25" width="28" height="9" fill="#1b1937" />
          <path d="M8 25h24" stroke="#ffdd85" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <div>
          <h1 className="font-display text-3xl text-center text-ink-900">{title}</h1>
          <p className="text-sm text-ink-500 text-center mt-1">{subtitle}</p>
        </div>
        <div>
          <label className="label text-center">أدخل الرمز السري (PIN)</label>
          <input
            name="pin"
            type="password"
            inputMode="numeric"
            autoFocus
            className="input text-center text-2xl tracking-widest num font-bold"
            placeholder="••••"
          />
        </div>
        {confirmField && (
          <div>
            <label className="label text-center">تأكيد الرمز السري</label>
            <input
              name="confirm"
              type="password"
              inputMode="numeric"
              className="input text-center text-2xl tracking-widest num font-bold"
              placeholder="••••"
            />
          </div>
        )}
        {state.error && (
          <p className="text-sm font-bold text-red-600 text-center bg-red-50 p-2 rounded-xl border border-red-100">
            {state.error}
          </p>
        )}
        <div className="pt-2">
          <button className="btn-sun w-full py-3 text-lg" disabled={pending}>
            {pending ? "لحظة..." : confirmField ? "احفظ الرمز وابدأ" : "ادخل"}
          </button>
        </div>
      </form>
    </div>
  );
}
