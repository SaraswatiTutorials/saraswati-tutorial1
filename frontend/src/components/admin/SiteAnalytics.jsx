import React, { useEffect, useState } from "react";
import {
  ArrowDownRight, ArrowUpRight, ChevronDown, ChevronUp, ExternalLink, FileText, MessageCircle, Minus, Monitor, Phone,
  RefreshCw, Send, Smartphone, Tablet,
} from "lucide-react";
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Bar, BarList, CARD, CsvButton, FIELD, FOCUS, Nothing, Panel, Problem, TD, TH, downloadCsv, pageLabel, time, useLoad, useThemeMode, when } from "./analyticsParts";
import PageInteraction from "./PageInteraction";

// Panel 1 → Insights → Analytics: the website's visitors.
//   Overview            the main numbers, next to the period before (GET /api/analytics/stats)
//   Pages and sections  what people see and click on each page (PageInteraction.jsx)
//   Visitors            each visit, step by step (GET /api/analytics/visits)
// How things are counted: backend/utils/siteAnalytics.js

const TABS = [["overview", "Overview"], ["pages", "Pages and sections"], ["visitors", "Visitors"]];
const PERIODS = [
  ["today", "Today", "yesterday by this time"], ["7d", "7 days", "the 7 days before"],
  ["30d", "30 days", "the 30 days before"], ["90d", "90 days", "the 90 days before"],
];
const percent = (v) => `${v}%`;
const METRICS = [
  { key: "visitors", label: "Visitors", help: "Different people who came" },
  { key: "visits", label: "Visits", help: "One person can visit more than once" },
  { key: "engaged", label: "Interested visits", show: percent, points: true, help: "Stayed 10 seconds, opened a second page, or clicked" },
  { key: "seconds", label: "Typical time", show: time, help: "The middle visit: half stayed longer, half shorter" },
  { key: "contacts", label: "WhatsApp or call", help: "Visits with a tap on WhatsApp or a phone number" },
  { key: "enquiries", label: "Enquiries", help: "Parent enquiry forms received" },
];
const CLARITY = `https://clarity.microsoft.com/projects/view/${import.meta.env.VITE_CLARITY_PROJECT_ID || "xbj2we9di2"}`;

// ─── Main numbers and chart ──────────────────────────────────────────────────

// Percent when there is enough to compare; the plain difference for small numbers, where
// "+100%" would only mean one more visitor
function change(metric, now, before) {
  const diff = now - before;
  if (!diff) return { dir: 0, text: "Same" };
  const sign = diff > 0 ? "+" : "−";
  const size = Math.abs(diff);
  if (metric.points) return { dir: diff, text: `${sign}${size} points` };
  if (before < 10) return { dir: diff, text: `${sign}${metric.show ? metric.show(size) : size}` };
  return { dir: diff, text: `${sign}${Math.round((size / before) * 100)}%` };
}
function Change({ metric, now, before, comparable }) {
  if (!comparable) return <span className="text-sm text-slate-500 dark:text-slate-400">No earlier data</span>;
  const { dir, text } = change(metric, now, before);
  const Icon = dir > 0 ? ArrowUpRight : dir < 0 ? ArrowDownRight : Minus;
  const tone = dir > 0 ? "text-emerald-700 dark:text-emerald-400" : dir < 0 ? "text-rose-700 dark:text-rose-400" : "text-slate-500 dark:text-slate-400";
  return <span className={`inline-flex items-center gap-0.5 text-sm font-medium ${tone}`}><Icon className="h-4 w-4" aria-hidden="true" />{text}</span>;
}

const pointLabel = (at, hourly, long) => new Date(at).toLocaleString("en-IN", {
  timeZone: "Asia/Kolkata", ...(hourly ? { hour: "numeric" } : { day: "numeric", month: "short", ...(long && { weekday: "short" }) }),
});

function ChartTip({ active, payload, metric, hourly }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  const show = metric.show || String;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-lg dark:border-slate-700 dark:bg-slate-900">
      <p className="font-medium text-slate-500 dark:text-slate-400">{pointLabel(p.at, hourly, true)}</p>
      <p className="mt-1 font-semibold text-slate-900 dark:text-white">{metric.label}: {show(p.now)}</p>
      <p className="text-slate-500 dark:text-slate-400">Before: {show(p.before)}</p>
    </div>
  );
}

function MainNumbers({ data, before }) {
  const [chosen, setChosen] = useState("visitors");
  const { isDark } = useThemeMode();
  const metric = METRICS.find((m) => m.key === chosen);
  const points = data.series.map((p) => ({ at: p.at, now: p.now[chosen], before: p.before[chosen] }));
  const blue = isDark ? "#338ced" : "#257de0";
  const grey = isDark ? "#64748b" : "#94a3b8";
  return (
    <section className={`${CARD} overflow-hidden`} aria-label="Main numbers">
      <div className="grid grid-cols-2 border-b border-slate-200 dark:border-slate-800 md:grid-cols-3 xl:grid-cols-6">
        {METRICS.map((m) => {
          const on = m.key === chosen;
          return (
            <button key={m.key} type="button" aria-pressed={on} title={m.help} onClick={() => setChosen(m.key)}
              className={`relative cursor-pointer border-slate-100 px-4 py-4 text-left transition dark:border-slate-800 sm:px-5 [&:nth-child(even)]:border-l md:[&:not(:nth-child(3n+1))]:border-l md:[&:nth-child(3n+1)]:border-l-0 xl:[&:not(:first-child)]:border-l ${FOCUS} focus-visible:ring-inset ${on ? "bg-white dark:bg-slate-900" : "bg-slate-50/80 hover:bg-white dark:bg-slate-950/30 dark:hover:bg-slate-900"}`}>
              {on && <span className="absolute inset-x-0 bottom-0 h-[3px] bg-[#257de0] dark:bg-[#338ced]" aria-hidden="true" />}
              <span className={`block text-sm font-medium ${on ? "text-slate-900 dark:text-white" : "text-slate-500 dark:text-slate-400"}`}>{m.label}</span>
              <span className="mt-1.5 block text-[28px] font-semibold leading-none tracking-tight text-slate-900 dark:text-white">{(m.show || String)(data.now[m.key])}</span>
              <span className="mt-2 block"><Change metric={m} now={data.now[m.key]} before={data.before[m.key]} comparable={data.before.visits > 0} /></span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 pt-4 text-sm sm:px-5">
        <p className="text-slate-500 dark:text-slate-400">{metric.help}</p>
        <p className="flex items-center gap-4 text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-5 rounded bg-[#257de0] dark:bg-[#338ced]" aria-hidden="true" />This period</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-5 border-t-2 border-dashed border-slate-400 dark:border-slate-500" aria-hidden="true" />{before[0].toUpperCase() + before.slice(1)}</span>
        </p>
      </div>
      <div className="h-72 px-2 pb-3 pt-3">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={points} margin={{ top: 8, right: 28, left: -8, bottom: 0 }}>
            <defs>
              <linearGradient id="analytics-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={blue} stopOpacity={0.2} /><stop offset="100%" stopColor={blue} stopOpacity={0} /></linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={isDark ? "#1e293b" : "#eef2f7"} />
            <XAxis dataKey="at" tickFormatter={(v) => pointLabel(v, data.hourly)} fontSize={12} tickLine={false} axisLine={false} stroke="#64748b" minTickGap={28} tickMargin={8} />
            <YAxis allowDecimals={false} tickFormatter={metric.show} fontSize={12} tickLine={false} axisLine={false} stroke="#64748b" width={56} />
            <Tooltip content={<ChartTip metric={metric} hourly={data.hourly} />} cursor={{ stroke: grey, strokeWidth: 1 }} />
            <Line type="linear" dataKey="before" stroke={grey} strokeWidth={1.5} strokeDasharray="4 4" dot={false} activeDot={false} isAnimationActive={false} />
            <Area type="linear" dataKey="now" stroke={blue} strokeWidth={2.5} fill="url(#analytics-fill)" dot={points.length < 10 ? { r: 3, fill: blue, strokeWidth: 0 } : false} activeDot={{ r: 5 }} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

// ─── Overview ────────────────────────────────────────────────────────────────

function Funnel({ steps }) {
  const first = steps[0].count || 1;
  return (
    <ol className="px-4 py-4 sm:px-5">
      {steps.map((s, i) => {
        const lost = i ? steps[i - 1].count - s.count : 0;
        const rate = (s.count / first) * 100;
        return (
          <li key={s.label}>
            {i > 0 && (
              <p className="py-1.5 pl-3 text-xs text-slate-500 dark:text-slate-400">
                {lost > 0 ? `${lost} stopped before this (${Math.round((lost / steps[i - 1].count) * 100)}%)` : "Nobody stopped here"}
              </p>
            )}
            <div className="relative overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800">
              <div className="absolute inset-y-0 left-0 rounded-r bg-[#257de0]/20 dark:bg-[#338ced]/30" style={{ width: `${rate}%` }} aria-hidden="true" />
              <div className="relative flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                <span className="font-medium text-slate-900 dark:text-white">{s.label}</span>
                <span className="shrink-0 tabular-nums text-slate-900 dark:text-white"><b className="font-semibold">{s.count}</b>
                  {i > 0 && <span className="ml-2 text-slate-600 dark:text-slate-300">{rate > 0 && rate < 1 ? "<1" : Math.round(rate)}%</span>}</span>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Sources({ rows }) {
  const most = Math.max(...rows.map((r) => r.visits), 1);
  return (
    <div className="overflow-x-auto px-1 pb-2 sm:px-2">
      <table className="w-full min-w-[440px]">
        <thead><tr className="border-b border-slate-100 dark:border-slate-800">
          <th className={TH}>Source</th><th className={`${TH} text-right`}>Visits</th><th className={`${TH} text-right`}>Interested</th>
          <th className={`${TH} text-right`}>WhatsApp or call</th><th className={`${TH} text-right`}>Enquiries</th>
        </tr></thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {rows.slice(0, 8).map((r) => (
            <tr key={r.name}>
              <td className="w-[34%] px-3 py-3 text-sm font-medium text-slate-900 dark:text-white">{r.name}<div className="mt-1.5"><Bar rate={(r.visits / most) * 100} /></div></td>
              <td className={`${TD} text-right`}>{r.visits}</td><td className={`${TD} text-right`}>{r.engaged}%</td>
              <td className={`${TD} text-right`}>{r.contacts}</td><td className={`${TD} text-right`}>{r.enquiries}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TopPages({ pages, period, onSections }) {
  const [all, setAll] = useState(false);
  const save = () => downloadCsv(`pages-${period}`, [
    ["Page", (p) => p.page], ["Views", (p) => p.views], ["Visitors", (p) => p.visitors], ["Typical seconds", (p) => p.seconds],
    ["Scrolled %", (p) => p.scroll], ["Visits that started here", (p) => p.entries], ["Left the site here %", (p) => p.exitRate],
  ], pages);
  return (
    <Panel title="Most opened pages" note="Choose a page to see its sections." action={<CsvButton onClick={save} />}>
      <div className="overflow-x-auto px-1 pb-2 sm:px-2">
        <table className="w-full min-w-[760px]">
          <thead><tr className="border-b border-slate-100 dark:border-slate-800">
            <th className={TH}>Page</th>
            {["Views", "Visitors", "Typical time", "Scrolled", "Started here", "Left the site here"].map((h) => <th key={h} className={`${TH} text-right`}>{h}</th>)}
          </tr></thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {pages.slice(0, all ? 100 : 8).map((p) => (
              <tr key={p.page} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                <td className="max-w-[300px] px-3 py-3">
                  <button type="button" onClick={() => onSections(p.page)} className={`block max-w-full cursor-pointer truncate rounded text-left text-sm font-semibold text-indigo-700 hover:underline dark:text-indigo-300 ${FOCUS}`}>{pageLabel(p.page)}</button>
                  <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{p.page}</span>
                </td>
                <td className={`${TD} text-right`}>{p.views}</td><td className={`${TD} text-right`}>{p.visitors}</td>
                <td className={`${TD} text-right`}>{p.seconds ? time(p.seconds) : "–"}</td><td className={`${TD} text-right`}>{p.seconds ? `${p.scroll}%` : "–"}</td>
                <td className={`${TD} text-right`}>{p.entries}</td><td className={`${TD} text-right`}>{p.exitRate}%</td>
              </tr>
            ))}
          </tbody>
        </table>
        {pages.length > 8 && (
          <button type="button" onClick={() => setAll((v) => !v)} className={`m-2 cursor-pointer rounded-lg px-3 py-2 text-sm font-semibold text-indigo-700 hover:underline dark:text-indigo-300 ${FOCUS}`}>
            {all ? "Show fewer" : `Show all ${pages.length}`}
          </button>
        )}
      </div>
    </Panel>
  );
}

const visitShares = (rows, limit = 6) => {
  const total = rows.reduce((sum, r) => sum + r.visits, 0) || 1;
  return rows.slice(0, limit).map((r) => ({ name: r.name, rate: (r.visits / total) * 100, value: `${r.visits} (${Math.round((r.visits / total) * 100)}%)` }));
};

function Technology({ data }) {
  const [view, setView] = useState("devices");
  return (
    <Panel title="Devices" action={
      <select aria-label="Show" value={view} onChange={(e) => setView(e.target.value)} className={`${FIELD} !py-1.5`}>
        <option value="devices">Device</option><option value="browsers">Browser</option><option value="systems">System</option>
      </select>
    }>
      <BarList rows={visitShares(data[view])} />
    </Panel>
  );
}

function HowCounted({ leftOut }) {
  return (
    <details className={`${CARD} group px-4 py-3 text-sm sm:px-5`}>
      <summary className={`flex cursor-pointer list-none items-center justify-between gap-3 rounded font-medium text-slate-700 dark:text-slate-200 ${FOCUS}`}>
        <span>{leftOut.robots + leftOut.own > 0 ? `${leftOut.robots} robot visits and ${leftOut.own} visits by our own team are left out` : "How these numbers are counted"}</span>
        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition group-open:rotate-180" aria-hidden="true" />
      </summary>
      <ul className="mt-3 list-disc space-y-1.5 pl-5 leading-6 text-slate-600 dark:text-slate-300">
        <li><b>Robots:</b> one page opened from outside India and left within 3 seconds, with no click. Most come from Facebook and other data centres.</li>
        <li><b>Our own team:</b> any browser that opened the admin panel.</li>
        <li><b>Private pages:</b> logins, dashboards and one-time links are not counted.</li>
        <li><b>Time:</b> a page counts for at most 30 minutes, so a forgotten open tab does not change the numbers.</li>
        <li><b>City:</b> found from the internet connection, so it can be a nearby city.</li>
        <li><b>Visitors:</b> a person who uses two devices counts as two.</li>
      </ul>
    </details>
  );
}

function Skeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading the numbers">
      <div className={`${CARD} h-[420px] animate-pulse`} />
      <div className="grid gap-5 lg:grid-cols-2"><div className={`${CARD} h-80 animate-pulse`} /><div className={`${CARD} h-80 animate-pulse`} /></div>
    </div>
  );
}

function Overview({ period, reload, onReload, onSections, onLive }) {
  const { data, error, loading } = useLoad(`/analytics/stats?period=${period}`, reload);
  const before = PERIODS.find(([key]) => key === period)[2];
  useEffect(() => { if (data) onLive(data.live); }, [data, onLive]);
  if (error) return <Problem message={error} retry={onReload} />;
  if (!data) return <Skeleton />;
  const people = data.newVisitors + data.returningVisitors || 1;
  const share = (n) => ({ rate: (n / people) * 100, value: `${n} (${Math.round((n / people) * 100)}%)` });
  return (
    <div className={`space-y-5 transition-opacity ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
      <MainNumbers data={data} before={before} />
      {!data.now.visits ? <div className={CARD}><Nothing>No visitors in this period yet.</Nothing></div> : (
        <>
          <div className="grid items-start gap-5 xl:grid-cols-2">
            <Panel title="From visit to enquiry" note="How far each visit got"><Funnel steps={data.funnel} /></Panel>
            <Panel title="Where visitors come from" note="Which source brings interested parents"><Sources rows={data.sources} /></Panel>
          </div>
          <TopPages pages={data.pages} period={period} onSections={onSections} />
          <div className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3">
            <Panel title="Cities"><BarList rows={visitShares(data.cities, 8)} /></Panel>
            <Technology data={data} />
            <div className="grid gap-5 md:col-span-2 md:grid-cols-2 xl:col-span-1 xl:grid-cols-1">
              <Panel title="New and returning visitors">
                <BarList rows={[{ name: "First time", ...share(data.newVisitors) }, { name: "Came before", ...share(data.returningVisitors) }]} />
              </Panel>
              <Panel title="Plans">
                <table className="w-full">
                  <thead><tr className="border-b border-slate-100 dark:border-slate-800"><th className={`${TH} sm:pl-5`}>Plan</th><th className={`${TH} text-right`}>Chosen</th><th className={`${TH} text-right sm:pr-5`}>Enquiries</th></tr></thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {data.plans.map((p) => <tr key={p.name}><td className={`${TD} sm:pl-5`}>{p.name}</td><td className={`${TD} text-right`}>{p.chosen}</td><td className={`${TD} text-right sm:pr-5`}>{p.enquiries}</td></tr>)}
                  </tbody>
                </table>
              </Panel>
            </div>
          </div>
        </>
      )}
      <HowCounted leftOut={data.leftOut} />
      <p className="text-sm text-slate-500 dark:text-slate-400">
        To watch recordings and heatmaps, open{" "}
        <a href={CLARITY} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-indigo-700 hover:underline dark:text-indigo-300">Microsoft Clarity <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /></a>.
      </p>
    </div>
  );
}

// ─── Visitors ────────────────────────────────────────────────────────────────

const SHOW = [["all", "All"], ["enquiry", "Sent an enquiry"], ["form", "Opened the form, did not send"], ["contact", "WhatsApp or call"], ["engaged", "Interested"]];
const DEVICE_ICONS = { Mobile: Smartphone, Tablet, Desktop: Monitor };
const EVENTS = {
  whatsapp_click: ["Tapped WhatsApp", MessageCircle], call_click: ["Tapped a phone number", Phone], book_demo: ["Clicked Book a demo", FileText],
  become_tutor: ["Clicked Become a tutor", FileText], explore_plan: ["Looked at a plan", FileText], choose_plan: ["Chose a plan", FileText], click_plan: ["Clicked a plan", FileText],
  database_saved_success: ["Sent the enquiry", Send], form_submitted: ["Sent the enquiry", Send],
};
const clock = (d) => new Date(d).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });
const visitorName = (v) => v.person?.name || (v.city ? `Visitor from ${v.city}` : "Visitor");

function Badge({ tone, children }) {
  const tones = {
    good: "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300",
    info: "bg-blue-50 text-blue-800 dark:bg-blue-500/10 dark:text-blue-300",
    wait: "bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300",
  };
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

function Timeline({ visit }) {
  const { data } = useLoad(`/page-interactions/session/${encodeURIComponent(visit.id)}`, 0);
  // The sections seen, for visits since section tracking went live: the nearest record of the same page
  const sectionsOf = (page) => {
    const near = (data?.views || []).filter((v) => v.page === page.page)
      .map((v) => ({ v, gap: Math.abs(new Date(v.createdAt) - new Date(page.at)) })).sort((a, b) => a.gap - b.gap)[0];
    return near && near.gap < 60000 ? near.v.sections.filter((s) => s.seen && s.key !== "top-menu").sort((a, b) => a.order - b.order) : [];
  };
  const steps = [...visit.pages.map((p) => ({ ...p, isPage: true })), ...visit.events].sort((a, b) => new Date(a.at) - new Date(b.at));
  return (
    <div className="border-t border-slate-100 bg-slate-50 px-4 py-4 dark:border-slate-800 dark:bg-slate-950/40 sm:px-5">
      <p className="text-sm text-slate-600 dark:text-slate-300">
        {[visit.person?.phone, visit.person?.email, [visit.city, visit.region, visit.country].filter(Boolean).join(", "), [visit.browser, visit.os].filter(Boolean).join(" on "), visit.ip && `IP ${visit.ip}`].filter(Boolean).join(" · ")}
      </p>
      <ol className="mt-4 space-y-4 border-l-2 border-slate-200 pl-5 dark:border-slate-700">
        {steps.map((s, i) => {
          const [label, Icon] = s.isPage ? [] : EVENTS[s.action] || [s.action, FileText];
          const seen = s.isPage ? sectionsOf(s) : [];
          return (
            <li key={i} className="relative text-sm">
              <span className={`absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-slate-50 dark:ring-slate-950 ${s.isPage ? "bg-slate-400" : "bg-[#257de0] dark:bg-[#338ced]"}`} aria-hidden="true" />
              <p className="flex flex-wrap items-center gap-x-2">
                {!s.isPage && <Icon className="h-4 w-4 text-[#257de0] dark:text-[#338ced]" aria-hidden="true" />}
                <span className="font-semibold text-slate-900 dark:text-white">{s.isPage ? pageLabel(s.page) : `${label}${s.plan ? `: ${s.plan}` : ""}`}</span>
                <span className="text-slate-500 dark:text-slate-400">{clock(s.at)}{s.isPage && s.seconds > 0 && `, stayed ${time(s.seconds)}, scrolled ${s.scroll}%`}</span>
              </p>
              {seen.length > 0 && <p className="mt-1 leading-6 text-slate-600 dark:text-slate-300">Saw: {seen.map((x) => x.name).join(", ")}</p>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Visitors({ period, reload, onReload }) {
  const [show, setShow] = useState("all");
  const [open, setOpen] = useState("");
  const { data, error, loading } = useLoad(`/analytics/visits?period=${period}&show=${show}`, reload);
  if (error) return <Problem message={error} retry={onReload} />;
  if (!data) return <Skeleton />;
  const save = () => downloadCsv(`visits-${period}`, [
    ["Time", (v) => when(v.start)], ["Name", (v) => v.person?.name], ["Phone", (v) => v.person?.phone], ["City", (v) => v.city], ["Source", (v) => v.source],
    ["Device", (v) => v.device], ["Pages", (v) => v.pages.length], ["Seconds", (v) => v.seconds], ["WhatsApp or call taps", (v) => v.contacts], ["Sent an enquiry", (v) => (v.sent ? "Yes" : "No")],
  ], data.visits);
  return (
    <div className={`space-y-4 transition-opacity ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Which visits">
        {SHOW.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={show === key} onClick={() => { setShow(key); setOpen(""); }}
            className={`cursor-pointer rounded-full border px-3.5 py-2 text-sm font-medium transition ${FOCUS} ${show === key ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"}`}>
            {label} <span className={`tabular-nums ${show === key ? "text-indigo-100" : "text-slate-500 dark:text-slate-400"}`}>{data.counts[key]}</span>
          </button>
        ))}
      </div>
      <Panel title="Visits" note={data.total > data.visits.length ? `The newest ${data.visits.length} of ${data.total}. Open one to follow it step by step.` : "Open one to follow it step by step."} action={<CsvButton onClick={save} />}>
        {!data.visits.length && <Nothing>No visits like this in this period.</Nothing>}
        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {data.visits.map((v) => {
            const Device = DEVICE_ICONS[v.device] || Monitor;
            const isOpen = open === v.id;
            return (
              <li key={v.id}>
                <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? "" : v.id)}
                  className={`flex w-full cursor-pointer items-center gap-3 px-4 py-3.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 sm:gap-4 sm:px-5 ${FOCUS} focus-visible:ring-inset`}>
                  <span className="hidden h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300 sm:grid"><Device className="h-5 w-5" aria-label={v.device} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="text-[15px] font-semibold text-slate-900 dark:text-white">{visitorName(v)}</span>
                      {v.sent ? <Badge tone="good">Sent an enquiry</Badge> : v.openedForm && <Badge tone="wait">Opened the form</Badge>}
                      {v.contacts > 0 && <Badge tone="info">WhatsApp or call</Badge>}
                    </span>
                    <span className="mt-0.5 block text-sm text-slate-500 dark:text-slate-400">
                      {when(v.start)}, from {v.source}, {v.pages.length} {v.pages.length === 1 ? "page" : "pages"}{v.seconds > 0 && `, ${time(v.seconds)}`}
                    </span>
                  </span>
                  {isOpen ? <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" /> : <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />}
                </button>
                {isOpen && <Timeline visit={v} />}
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
}

// ─── The page ────────────────────────────────────────────────────────────────

export default function SiteAnalytics() {
  const [tab, setTab] = useState("overview");
  const [period, setPeriod] = useState("7d");
  const [page, setPage] = useState(""); // the page opened in Pages and sections
  const [reload, setReload] = useState(0);
  const [live, setLive] = useState(null);
  const refresh = () => setReload((n) => n + 1);

  // New numbers every minute while this tab is on screen
  useEffect(() => {
    const timer = setInterval(() => { if (document.visibilityState === "visible" && period !== "90d") setReload((n) => n + 1); }, 60000);
    return () => clearInterval(timer);
  }, [period]);

  const openPage = (path) => { setPage(path); setTab("pages"); window.scrollTo({ top: 0 }); };
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex flex-wrap gap-x-6 gap-y-1" role="tablist" aria-label="Analytics">
          {TABS.map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => { setTab(key); setPage(""); }}
              className={`cursor-pointer border-b-2 pb-2 pt-1 text-[15px] font-semibold transition ${FOCUS} ${tab === key ? "border-indigo-600 text-slate-900 dark:border-indigo-400 dark:text-white" : "border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {live !== null && (
            <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300">
              <span className={`h-2 w-2 rounded-full ${live ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"}`} aria-hidden="true" />
              {live} on the website now
            </span>
          )}
          <div className="flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900" role="group" aria-label="Period">
            {PERIODS.map(([key, label]) => (
              <button key={key} type="button" aria-pressed={period === key} onClick={() => setPeriod(key)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition ${FOCUS} ${period === key ? "bg-indigo-600 text-white" : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"}`}>
                {label}
              </button>
            ))}
          </div>
          <button type="button" onClick={refresh} aria-label="Refresh the numbers" title="Refresh the numbers" className={`${FIELD} cursor-pointer !px-2.5 hover:bg-slate-50 dark:hover:bg-slate-800`}><RefreshCw className="h-5 w-5" aria-hidden="true" /></button>
        </div>
      </div>
      {tab === "overview" && <Overview period={period} reload={reload} onReload={refresh} onSections={openPage} onLive={setLive} />}
      {tab === "pages" && <PageInteraction period={period} page={page} onOpen={(path) => { setPage(path); window.scrollTo({ top: 0 }); }} reload={reload} onReload={refresh} />}
      {tab === "visitors" && <Visitors period={period} reload={reload} onReload={refresh} />}
    </div>
  );
}
