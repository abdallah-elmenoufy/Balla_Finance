"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

type Item = { href: string; label: string; short: string; icon: string };

const items: Item[] = [
  { href: "/", label: "الرئيسية", short: "الرئيسية", icon: "home" },
  { href: "/people", label: "الأمانات والديون", short: "الديون", icon: "hands" },
  { href: "/transactions", label: "العمليات", short: "العمليات", icon: "list" },
  { href: "/accounts", label: "الحسابات والبطاقات", short: "الحسابات", icon: "bank" },
  { href: "/bnpl", label: "الأقساط", short: "الأقساط", icon: "calendar" },
  { href: "/reports", label: "التقارير", short: "التقارير", icon: "chart" },
  { href: "/settings", label: "الإعدادات", short: "الإعدادات", icon: "gear" },
];

const mobileMain = items.slice(0, 4);
const mobileMore = items.slice(4);

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/* Simple line icons, drawn on a 24px grid. */
function Icon({ name, className = "size-5" }: { name: string; className?: string }) {
  const p = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      {name === "home" && (
        <path {...p} d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />
      )}
      {name === "hands" && (
        <>
          <path {...p} d="M3 12h3l3 2h4a1.5 1.5 0 0 1 0 3h-3" />
          <path {...p} d="M13 17h4l3.5-3.2a1.4 1.4 0 0 0-2-2L16 14" />
          <circle {...p} cx="15" cy="6" r="2.5" />
        </>
      )}
      {name === "list" && (
        <path {...p} d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
      )}
      {name === "bank" && (
        <path {...p} d="M3 9.5 12 4l9 5.5M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20.5h18" />
      )}
      {name === "calendar" && (
        <>
          <rect {...p} x="3.5" y="5" width="17" height="15.5" rx="2.5" />
          <path {...p} d="M3.5 10h17M8 3v4M16 3v4" />
        </>
      )}
      {name === "chart" && <path {...p} d="M4 20V10M10 20V4M16 20v-7M21 20H3" />}
      {name === "gear" && (
        <>
          <circle {...p} cx="12" cy="12" r="3" />
          <path
            {...p}
            d="M19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3 1a7 7 0 0 0-2-1.2L14.2 3h-4l-.4 2.7a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.5a7 7 0 0 0 0 2.4l-2 1.5 2 3.4 2.4-1a7 7 0 0 0 2 1.2l.4 2.7h4l.4-2.7a7 7 0 0 0 2-1.2l2.3 1 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z"
          />
        </>
      )}
      {name === "more" && (
        <path {...p} d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth={3} />
      )}
    </svg>
  );
}

function Logo() {
  return (
    <div className="flex items-center gap-3">
      {/* A rising sun over a horizon: the mark of the app */}
      <svg viewBox="0 0 40 40" className="size-10 shrink-0" aria-hidden="true">
        <rect width="40" height="40" rx="12" fill="#2b2846" />
        <circle cx="20" cy="25" r="9" fill="#ffb627" />
        <rect x="6" y="25" width="28" height="9" fill="#2b2846" />
        <path d="M8 25h24" stroke="#ffdd85" strokeWidth="2" strokeLinecap="round" />
        <path d="M11 29.5h18" stroke="#6f6b8d" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <div>
        <div className="font-display text-xl leading-none text-white">بلّا</div>
        <div className="text-[11px] text-ink-400 mt-1">طريقك لسداد كل ما عليك</div>
      </div>
    </div>
  );
}

export default function Nav() {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreActive = mobileMore.some((it) => isActive(pathname, it.href));

  return (
    <>
      {/* Desktop sidebar (on the right, since the app reads right-to-left) */}
      <aside className="no-print hidden md:flex fixed inset-y-0 start-0 w-64 flex-col bg-ink-900 text-ink-100 p-5 z-20">
        <div className="px-2 pb-8 pt-1">
          <Logo />
        </div>
        <nav className="flex flex-col gap-1">
          {items.map((it) => {
            const active = isActive(pathname, it.href);
            return (
              <Link
                key={it.href}
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`relative rounded-2xl px-3.5 py-2.5 text-[15px] flex items-center gap-3 transition-colors ${
                  active
                    ? "bg-ink-800 text-white font-semibold"
                    : "text-ink-300 hover:bg-ink-800/60 hover:text-white"
                }`}
              >
                {active && (
                  <span className="absolute start-0 top-2.5 bottom-2.5 w-1 rounded-full bg-sun-400" />
                )}
                <Icon name={it.icon} className={`size-5 ${active ? "text-sun-400" : ""}`} />
                <span>{it.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto rounded-2xl bg-ink-800/70 p-4 text-sm text-ink-300 leading-relaxed">
          «مَن أَخَذَ أَمْوَالَ النَّاسِ يُرِيدُ أَدَاءَهَا أَدَّى اللَّهُ عَنْهُ»
          <div className="text-[11px] text-ink-500 mt-1">صحيح البخاري</div>
        </div>
      </aside>

      {/* Mobile bottom bar */}
      <nav className="no-print md:hidden fixed bottom-0 inset-x-0 z-30 bg-ink-900/95 backdrop-blur text-ink-300 border-t border-ink-800 pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5">
          {mobileMain.map((it) => {
            const active = isActive(pathname, it.href);
            return (
              <Link
                key={it.href}
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 py-2.5 text-[11px] ${
                  active ? "text-white font-semibold" : ""
                }`}
              >
                <Icon name={it.icon} className={`size-6 ${active ? "text-sun-400" : ""}`} />
                {it.short}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen((o) => !o)}
            aria-expanded={moreOpen}
            className={`flex flex-col items-center gap-1 py-2.5 text-[11px] cursor-pointer ${
              moreActive || moreOpen ? "text-white font-semibold" : ""
            }`}
          >
            <Icon name="more" className={`size-6 ${moreActive ? "text-sun-400" : ""}`} />
            المزيد
          </button>
        </div>
        {moreOpen && (
          <div className="absolute bottom-full inset-x-3 mb-3 rounded-3xl bg-ink-900 border border-ink-800 p-2 shadow-2xl animate-rise">
            {mobileMore.map((it) => (
              <Link
                key={it.href}
                href={it.href}
                onClick={() => setMoreOpen(false)}
                className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${
                  isActive(pathname, it.href) ? "bg-ink-800 text-white" : "text-ink-200"
                }`}
              >
                <Icon name={it.icon} />
                {it.label}
              </Link>
            ))}
          </div>
        )}
      </nav>
    </>
  );
}
