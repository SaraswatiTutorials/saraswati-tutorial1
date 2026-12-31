import React, { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { MONTHS, dayKey, isMonth, isPicked, isRange, monthKey, periodLabel, rangeOf } from "../../utils/leadPeriod";

/**
 * The calendar beside "All time": January to December of any year, or own dates.
 * `counts`: leads per month ({ "2026-08": 12 }), or null while they load.
 */
export default function PeriodCalendar({ period, onPeriod, counts }) {
  const now = new Date();
  const thisMonth = monthKey(now);
  const today = dayKey(now);
  const thisYear = now.getFullYear();
  const box = useRef(null);
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(thisYear);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const picked = isPicked(period);
  const firstYear = Math.min(thisYear, ...Object.keys(counts || {}).map((k) => Number(k.slice(0, 4))));

  useEffect(() => {
    if (!open) return undefined;
    const outside = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") { setOpen(false); box.current?.querySelector("button")?.focus(); } };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", esc); };
  }, [open]);

  const toggle = () => {
    if (!open) {
      setYear(picked ? Number(period.slice(0, 4)) : thisYear);
      const [a, b] = isRange(period) ? period.split("..") : ["", ""];
      setFrom(a);
      setTo(b);
    }
    setOpen(!open);
  };
  const pick = (value) => { onPeriod(value); setOpen(false); };

  const arrow = "inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:cursor-default disabled:opacity-30 dark:text-slate-200 dark:hover:bg-slate-800";
  const input = "mt-1 h-10 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:[color-scheme:dark]";
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label={picked ? `Calendar: ${periodLabel(period)}` : "Calendar"}
        onClick={toggle}
        className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition ${picked
          ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
          : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"}`}
      >
        <CalendarDays className="h-4 w-4" /> {picked ? periodLabel(period) : "Calendar"} <ChevronDown className="h-4 w-4" />
      </button>

      {open && (
        <div role="dialog" aria-label="Choose a month or dates" className="absolute right-0 top-full z-30 mt-2 w-[min(340px,calc(100vw-48px))] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <button type="button" aria-label="Year before" disabled={year <= firstYear} onClick={() => setYear(year - 1)} className={arrow}><ChevronLeft className="h-5 w-5" /></button>
            <span className="text-base font-bold tabular-nums text-slate-900 dark:text-white" aria-live="polite">{year}</span>
            <button type="button" aria-label="Year after" disabled={year >= thisYear} onClick={() => setYear(year + 1)} className={arrow}><ChevronRight className="h-5 w-5" /></button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {MONTHS.map((name, i) => {
              const key = `${year}-${String(i + 1).padStart(2, "0")}`;
              const on = isMonth(period) && period === key;
              const n = counts?.[key] || 0;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={key > thisMonth}
                  aria-pressed={on}
                  onClick={() => pick(key)}
                  className={`cursor-pointer rounded-xl border px-2 py-2 text-center transition disabled:cursor-default disabled:opacity-40 ${on
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : `text-slate-900 enabled:hover:bg-slate-50 dark:text-white dark:enabled:hover:bg-slate-800 ${key === thisMonth ? "border-indigo-400" : "border-slate-200 dark:border-slate-700"}`}`}
                >
                  <span className="block text-sm font-bold">{name}</span>
                  <span className={`block text-xs ${on ? "text-indigo-100" : "text-slate-500 dark:text-slate-400"}`}>
                    {key > thisMonth ? "–" : counts ? `${n} ${n === 1 ? "lead" : "leads"}` : "…"}
                  </span>
                </button>
              );
            })}
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); if (from && to) pick(rangeOf(from, to)); }}
            className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-700"
          >
            <p className="mb-2 text-sm font-bold text-slate-900 dark:text-white">Or choose your own dates</p>
            <div className="grid grid-cols-2 gap-2">
              <label className="min-w-0 text-xs font-semibold text-slate-600 dark:text-slate-300">From
                <input type="date" required max={today} value={from} onChange={(e) => setFrom(e.target.value)} className={input} />
              </label>
              <label className="min-w-0 text-xs font-semibold text-slate-600 dark:text-slate-300">To
                <input type="date" required max={today} value={to} onChange={(e) => setTo(e.target.value)} className={input} />
              </label>
            </div>
            <button type="submit" className="mt-3 h-10 w-full cursor-pointer rounded-lg bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700">Show these dates</button>
          </form>
        </div>
      )}
    </div>
  );
}
