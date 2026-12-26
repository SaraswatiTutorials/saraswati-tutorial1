import React, { useEffect, useState } from "react";
import { AlertTriangle, FileDown } from "lucide-react";
import { API_BASE } from "../../config";
import { useTheme } from "../../context/ThemeContext";

// Shared by the tabs of Panel 1 → Insights → Analytics (SiteAnalytics.jsx, PageInteraction.jsx)

export const CARD = "rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900";
export const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500";
export const FIELD = `rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 ${FOCUS}`;
export const TH = "px-3 py-2.5 text-left text-xs font-semibold text-slate-500 dark:text-slate-400";
export const TD = "px-3 py-3 text-sm tabular-nums text-slate-700 dark:text-slate-200";
// One blue for every bar and line: checked for both modes with the location map's colours
export const BAR = "bg-[#257de0] dark:bg-[#338ced]";

export const time = (seconds) => {
  const s = Math.round(seconds || 0);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
};
export const when = (d) => new Date(d).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
export const shortDay = (d) => new Date(`${d}T12:00:00+05:30`).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" });
export const pageLabel = (path) => {
  if (path === "/") return "Home page";
  const words = decodeURIComponentSafe(path).split("/").filter(Boolean).join(" / ").replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};
function decodeURIComponentSafe(value) {
  try { return decodeURIComponent(value); } catch { return value; }
}

async function api(path, signal) {
  const res = await fetch(`${API_BASE}${path}`, {
    signal, headers: { Authorization: `Bearer ${localStorage.getItem("adminToken")}` },
  });
  if (res.status === 401) {
    localStorage.removeItem("adminToken");
    window.location.assign("/admin-login");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}

// Loads path; keeps the old numbers on screen while the new ones come
export function useLoad(path, reload) {
  const [state, setState] = useState({ data: null, error: "", loading: true });
  useEffect(() => {
    const stop = new AbortController();
    setState((s) => ({ ...s, loading: true, error: "" }));
    api(path, stop.signal)
      .then((data) => setState({ data, error: "", loading: false }))
      .catch((e) => { if (!stop.signal.aborted) setState((s) => ({ ...s, error: e.message, loading: false })); });
    return () => stop.abort();
  }, [path, reload]);
  return state;
}

export function Stat({ label, value, note }) {
  return (
    <div className={`${CARD} p-4`}>
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">{value}</p>
      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{note}</p>
    </div>
  );
}

export function Panel({ title, note, action, children, className = "" }) {
  return (
    <section className={`${CARD} min-w-0 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-slate-800 sm:px-5">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h2>
          {note && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{note}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export const Nothing = ({ children }) => <p className="px-5 py-8 text-center text-sm text-slate-500 dark:text-slate-400">{children}</p>;

export function Bar({ rate }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" aria-hidden="true">
      <div className={`h-full rounded-r ${BAR}`} style={{ width: `${rate}%` }} />
    </div>
  );
}

// Name, bar and number, for the short lists (devices, sources, scroll, next pages)
export function BarList({ rows }) {
  return (
    <ul className="space-y-3 px-4 py-4 sm:px-5">
      {rows.map((r) => (
        <li key={r.name} title={`${r.name}: ${r.value}`}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-slate-700 dark:text-slate-200">{r.name}</span>
            <span className="shrink-0 tabular-nums text-slate-500 dark:text-slate-400">{r.value}</span>
          </div>
          <Bar rate={r.rate} />
        </li>
      ))}
    </ul>
  );
}
export const shares = (rows, label = (n) => n) => {
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  return rows.slice(0, 6).map((r) => {
    const rate = Math.round((r.count / total) * 100);
    return { name: label(r.name), rate, value: `${r.count} (${rate}%)` };
  });
};

export function useThemeMode() {
  const { resolvedTheme } = useTheme();
  return { isDark: resolvedTheme === "dark" };
}

export function Problem({ message, retry }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200" role="alert">
      <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span className="flex-1">{message}</span>
      <button type="button" onClick={retry} className={`cursor-pointer rounded-lg px-3 py-1.5 font-semibold underline ${FOCUS}`}>Try again</button>
    </div>
  );
}

/** Saves rows as a file that opens in Excel. columns: [[heading, (row) => value]] */
export function downloadCsv(name, columns, rows) {
  // A value starting with = + - @ would run as a formula in Excel
  const cell = (v) => `"${String(v ?? "").replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;
  const lines = [columns.map(([heading]) => cell(heading)), ...rows.map((r) => columns.map(([, value]) => cell(value(r))))];
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\ufeff" + lines.map((l) => l.join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  link.download = `${name}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
export function CsvButton({ onClick }) {
  return (
    <button type="button" onClick={onClick} className={`${FIELD} inline-flex shrink-0 cursor-pointer items-center gap-2 font-medium hover:bg-slate-50 dark:hover:bg-slate-800`}>
      <FileDown className="h-4 w-4" aria-hidden="true" /> Download
    </button>
  );
}
