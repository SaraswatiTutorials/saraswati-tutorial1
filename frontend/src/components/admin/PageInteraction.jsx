import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft, ChevronDown, ChevronUp, ExternalLink, FormInput, Link2, Mail, MessageCircle, MousePointerClick, Phone, Search,
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarList, Bar, CARD, FIELD, FOCUS, Nothing, Panel, Problem, Stat, TD, TH, pageLabel, shares, shortDay, time, useLoad, useThemeMode, when } from "./analyticsParts";

// Analytics → Pages and sections. Every page of the website, and inside a page every
// section: who reached it, how long they stayed, what they clicked and where they stopped.
// Data: GET /api/page-interactions (backend/utils/pageInteractions.js).

const KINDS = {
  whatsapp: ["WhatsApp", MessageCircle], call: ["Call", Phone], email: ["Email", Mail],
  link: ["Link", Link2], button: ["Button", MousePointerClick], field: ["Form box", FormInput],
};

function DailyChart({ daily }) {
  const { isDark } = useThemeMode();
  const color = isDark ? "#338ced" : "#257de0";
  return (
    <div className="h-56 px-2 py-4">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={daily} margin={{ top: 8, right: 28, left: -16, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={isDark ? "#1e293b" : "#e2e8f0"} />
          <XAxis dataKey="date" tickFormatter={shortDay} fontSize={12} tickLine={false} axisLine={false} stroke="#64748b" minTickGap={24} />
          <YAxis allowDecimals={false} fontSize={12} tickLine={false} axisLine={false} stroke="#64748b" />
          <Tooltip
            labelFormatter={shortDay} formatter={(v) => [v, "Page views"]}
            contentStyle={{ background: isDark ? "#0f172a" : "#fff", border: `1px solid ${isDark ? "#334155" : "#e2e8f0"}`, borderRadius: 12, fontSize: 13 }}
            labelStyle={{ color: isDark ? "#e2e8f0" : "#0f172a" }} itemStyle={{ color: isDark ? "#e2e8f0" : "#0f172a" }}
          />
          <Area type="linear" dataKey="count" stroke={color} strokeWidth={2} fill={color} fillOpacity={0.12} dot={daily.length < 10} activeDot={{ r: 5 }} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
// ─── All pages ───────────────────────────────────────────────────────────────

const PAGE_COLUMNS = [
  ["views", "Views"], ["visitors", "Visitors"], ["avgSeconds", "Average time", time], ["avgScroll", "Scrolled", (v) => `${v}%`],
  ["clicks", "Clicks"], ["contactRate", "WhatsApp or call", (v) => `${v}%`], ["leftRate", "Left the site", (v) => `${v}%`],
];

function PagesTable({ pages, onOpen }) {
  const [find, setFind] = useState("");
  const [sort, setSort] = useState({ key: "views", down: true });
  const rows = useMemo(() => {
    const words = find.trim().toLowerCase();
    return pages.filter((p) => !words || `${p.page} ${pageLabel(p.page)}`.toLowerCase().includes(words))
      .sort((a, b) => (a[sort.key] - b[sort.key]) * (sort.down ? -1 : 1));
  }, [pages, find, sort]);
  return (
    <Panel title="Pages" note="Open a page to see its sections.">
      <div className="px-4 pt-3 sm:px-5">
        <label className="relative block max-w-sm">
          <span className="sr-only">Find a page</span>
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find a page" className={`${FIELD} w-full pl-9`} />
        </label>
      </div>
      <div className="overflow-x-auto px-1 pb-2 sm:px-2">
        <table className="w-full min-w-[820px]">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800">
              <th className={TH}>Page</th>
              {PAGE_COLUMNS.map(([key, label]) => (
                <th key={key} className={`${TH} text-right`} aria-sort={sort.key === key ? (sort.down ? "descending" : "ascending") : undefined}>
                  <button type="button" onClick={() => setSort((s) => ({ key, down: s.key === key ? !s.down : true }))}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded hover:text-slate-900 dark:hover:text-white ${FOCUS}`}>
                    {label}
                    {sort.key === key && (sort.down ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {rows.map((p) => (
              <tr key={p.page} onClick={() => onOpen(p.page)} className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50">
                <td className="max-w-[280px] px-3 py-3">
                  <button type="button" onClick={(e) => { e.stopPropagation(); onOpen(p.page); }}
                    className={`block max-w-full cursor-pointer truncate rounded text-left text-sm font-semibold text-indigo-700 hover:underline dark:text-indigo-300 ${FOCUS}`}>
                    {pageLabel(p.page)}
                  </button>
                  <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{p.page}</span>
                </td>
                {PAGE_COLUMNS.map(([key, , show = String]) => <td key={key} className={`${TD} text-right`}>{show(p[key])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <Nothing>No page matches “{find}”.</Nothing>}
      </div>
    </Panel>
  );
}

function Overview({ query, reload, retry, onOpen, onSources }) {
  const { data, error, loading } = useLoad(`/page-interactions/overview?${query}`, reload);
  useEffect(() => { if (data) onSources(data.sources.map((s) => s.name)); }, [data, onSources]);
  if (error) return <Problem message={error} retry={retry} />;
  if (!data) return <div className={CARD}><Nothing>Loading…</Nothing></div>;
  const t = data.totals;
  if (!t.views) {
    return (
      <div className={`${CARD} px-6 py-14 text-center`}>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">No visits recorded for this choice yet</h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-slate-500 dark:text-slate-400">
          Section tracking counts visits from the day it went live. Older visits are in Overview. Try a longer period, or
          remove the filters.
        </p>
      </div>
    );
  }
  return (
    <div className={`space-y-5 transition-opacity ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Visitors" value={t.visitors} note={`${t.sessions} visits to the site`} />
        <Stat label="Page views" value={t.views} note={`${t.pagesPerSession} pages per visit`} />
        <Stat label="Average time" value={time(t.avgSeconds)} note="on one page, in use" />
        <Stat label="Scrolled" value={`${t.avgScroll}%`} note="of the page, on average" />
        <Stat label="Clicks" value={t.clicks} note={`${t.clickRate}% of views had a click`} />
        <Stat label="WhatsApp or call" value={t.contacts} note={`${t.contactRate}% of views`} />
      </div>
      {data.daily.length > 1 && <Panel title="Page views each day"><DailyChart daily={data.daily} /></Panel>}
      <PagesTable pages={data.pages} onOpen={onOpen} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Devices" note="Page views by device"><BarList rows={shares(data.devices)} /></Panel>
        <Panel title="Where visitors came from" note="Page views by source"><BarList rows={shares(data.sources)} /></Panel>
      </div>
    </div>
  );
}

// ─── One page ────────────────────────────────────────────────────────────────

function Sections({ sections, views }) {
  if (!sections.length) return <Nothing>This page has no separate sections.</Nothing>;
  return (
    <div className="overflow-x-auto px-1 pb-2 sm:px-2">
      <table className="w-full min-w-[760px]">
        <thead>
          <tr className="border-b border-slate-100 dark:border-slate-800">
            <th className={TH}>Section, from top to bottom</th>
            <th className={`${TH} w-[30%]`}>Reached by</th>
            <th className={`${TH} text-right`}>Average time</th>
            <th className={`${TH} text-right`}>Clicks</th>
            <th className={`${TH} text-right`}>Clicked by</th>
            <th className={`${TH} text-right`}>Stopped here</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {sections.map((s, i) => {
            const menu = s.key === "top-menu"; // always on screen: only its clicks mean something
            return (
              <tr key={s.key}>
                <td className="px-3 py-3 text-sm">
                  <span className="mr-2 inline-block w-5 text-right tabular-nums text-slate-400">{i + 1}</span>
                  <span className="font-medium text-slate-900 dark:text-white">{s.name}</span>
                </td>
                <td className="px-3 py-3" title={menu ? undefined : `${s.reached} of ${views} views`}>
                  {menu ? <span className="text-sm text-slate-500 dark:text-slate-400">Always on screen</span> : (
                    <div className="flex items-center gap-3">
                      <Bar rate={s.reachRate} />
                      <span className="w-10 shrink-0 text-right text-sm tabular-nums text-slate-700 dark:text-slate-200">{s.reachRate}%</span>
                    </div>
                  )}
                </td>
                <td className={`${TD} text-right`}>{menu ? "–" : time(s.avgSeconds)}</td>
                <td className={`${TD} text-right`}>{s.clicks}</td>
                <td className={`${TD} text-right`}>{menu ? "–" : `${s.clickRate}%`}</td>
                <td className={`${TD} text-right`}>{menu ? "–" : `${s.stopRate}%`}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Kind({ kind }) {
  const [label, Icon] = KINDS[kind] || KINDS.button;
  return <span className="inline-flex items-center gap-1.5 whitespace-nowrap"><Icon className="h-4 w-4 text-slate-400" aria-hidden="true" />{label}</span>;
}

function Clicks({ actions }) {
  const [all, setAll] = useState(false);
  if (!actions.length) return <Nothing>Nobody clicked on this page yet.</Nothing>;
  const rows = all ? actions : actions.slice(0, 10);
  return (
    <div className="overflow-x-auto px-1 pb-2 sm:px-2">
      <table className="w-full min-w-[620px]">
        <thead>
          <tr className="border-b border-slate-100 dark:border-slate-800">
            <th className={TH}>What they clicked</th><th className={TH}>Section</th><th className={TH}>Type</th>
            <th className={`${TH} text-right`}>Clicks</th><th className={`${TH} text-right`}>In views</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {rows.map((a) => (
            <tr key={`${a.section}|${a.label}|${a.kind}|${a.to}`}>
              <td className="px-3 py-3 text-sm">
                <span className="font-medium text-slate-900 dark:text-white">{a.label}</span>
                {a.kind === "link" && a.to && <span className="block text-xs text-slate-500 dark:text-slate-400">goes to {a.to}</span>}
              </td>
              <td className={TD}>{a.section}</td>
              <td className={TD}><Kind kind={a.kind} /></td>
              <td className={`${TD} text-right`}>{a.count}</td>
              <td className={`${TD} text-right`}>{a.visits}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {actions.length > 10 && (
        <button type="button" onClick={() => setAll((v) => !v)} className={`m-2 cursor-pointer rounded-lg px-3 py-2 text-sm font-semibold text-indigo-700 hover:underline dark:text-indigo-300 ${FOCUS}`}>
          {all ? "Show fewer" : `Show all ${actions.length}`}
        </button>
      )}
    </div>
  );
}

function Fields({ fields }) {
  return (
    <div className="overflow-x-auto px-1 pb-2 sm:px-2">
      <table className="w-full min-w-[420px]">
        <thead>
          <tr className="border-b border-slate-100 dark:border-slate-800">
            <th className={TH}>Form box</th><th className={`${TH} w-[35%]`}>Opened by</th><th className={`${TH} text-right`}>Last one opened</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {fields.map((f) => (
            <tr key={f.label}>
              <td className={`${TD} font-medium`}>{f.label}</td>
              <td className="px-3 py-3" title={`${f.visits} views`}>
                <div className="flex items-center gap-3"><Bar rate={f.rate} /><span className="w-10 shrink-0 text-right text-sm tabular-nums text-slate-700 dark:text-slate-200">{f.rate}%</span></div>
              </td>
              <td className={`${TD} text-right`}>{f.last}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Everything one visitor did in this visit to the site, page by page
function Journey({ session }) {
  const { data, error } = useLoad(`/page-interactions/session/${encodeURIComponent(session)}`, 0);
  if (error) return <p className="px-5 py-4 text-sm text-rose-700 dark:text-rose-300">{error}</p>;
  if (!data) return <p className="px-5 py-4 text-sm text-slate-500">Loading…</p>;
  return (
    <ol className="space-y-4 bg-slate-50 px-4 py-4 dark:bg-slate-950/40 sm:px-5">
      {data.views.map((v, i) => {
        const names = new Map(v.sections.map((s) => [s.key, s.name]));
        const seen = v.sections.filter((s) => s.seen && s.key !== "top-menu").sort((a, b) => a.order - b.order);
        return (
          <li key={v._id} className="text-sm">
            <p className="font-semibold text-slate-900 dark:text-white">
              {i + 1}. {pageLabel(v.page)}
              <span className="ml-2 font-normal text-slate-500 dark:text-slate-400">{when(v.createdAt)}, {time(v.seconds)}, scrolled {v.scroll}%</span>
            </p>
            {seen.length > 0 && (
              <p className="mt-1 leading-6 text-slate-600 dark:text-slate-300">
                <span className="text-slate-500 dark:text-slate-400">Saw: </span>
                {seen.map((s) => `${s.name} (${time(s.seconds)})`).join(", ")}
              </p>
            )}
            {v.actions.length > 0 && (
              <ul className="mt-1.5 space-y-1">
                {v.actions.map((a, n) => (
                  <li key={n} className="flex flex-wrap items-center gap-x-2 text-slate-600 dark:text-slate-300">
                    <Kind kind={a.kind} />
                    <span className="font-medium text-slate-900 dark:text-white">{a.label}</span>
                    {a.count > 1 && <span>{a.count} times</span>}
                    {names.get(a.section) && <span className="text-slate-500 dark:text-slate-400">in {names.get(a.section)}</span>}
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function RecentVisits({ recent }) {
  const [open, setOpen] = useState("");
  const [all, setAll] = useState(false);
  return (
    <>
    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
      {(all ? recent : recent.slice(0, 10)).map((v) => (
        <li key={v.id}>
          <button type="button" aria-expanded={open === v.id} onClick={() => setOpen((o) => (o === v.id ? "" : v.id))}
            className={`flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50 sm:px-5 ${FOCUS}`}>
            <span className="min-w-0 flex-1">
              <span className="font-medium text-slate-900 dark:text-white">{when(v.createdAt)}</span>
              <span className="ml-2 text-slate-500 dark:text-slate-400">{v.device}, {v.source}</span>
              <span className="mt-0.5 block text-slate-600 dark:text-slate-300">
                {time(v.seconds)}, {v.clicks} {v.clicks === 1 ? "click" : "clicks"}{v.lastSection && `, stopped at ${v.lastSection}`}
              </span>
            </span>
            {open === v.id ? <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" /> : <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />}
          </button>
          {open === v.id && <Journey session={v.session_id} />}
        </li>
      ))}
    </ul>
    {recent.length > 10 && (
      <button type="button" onClick={() => setAll((v) => !v)} className={`m-2 cursor-pointer rounded-lg px-3 py-2 text-sm font-semibold text-indigo-700 hover:underline dark:text-indigo-300 ${FOCUS}`}>
        {all ? "Show fewer" : `Show the last ${recent.length}`}
      </button>
    )}
    </>
  );
}

function PageDetail({ page, query, reload, retry, onBack }) {
  const { data, error, loading } = useLoad(`/page-interactions/page?path=${encodeURIComponent(page)}&${query}`, reload);
  const t = data?.totals;
  return (
    <div className={`space-y-5 transition-opacity ${loading && data ? "opacity-60" : ""}`} aria-busy={loading}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" onClick={onBack} className={`${FIELD} inline-flex cursor-pointer items-center gap-2 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800`}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All pages
        </button>
        <div className="min-w-0">
          <h2 className="truncate text-xl font-semibold tracking-tight text-slate-900 dark:text-white">{pageLabel(page)}</h2>
          <a href={page} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:underline dark:text-slate-400">
            {page} <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
      {error && <Problem message={error} retry={retry} />}
      {!data && !error && <div className={CARD}><Nothing>Loading…</Nothing></div>}
      {data && !t.views && <div className={CARD}><Nothing>No visits to this page for this choice.</Nothing></div>}
      {data && t.views > 0 && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Stat label="Page views" value={t.views} note={`${t.visitors} visitors`} />
            <Stat label="Average time" value={time(t.avgSeconds)} note="page open and in use" />
            <Stat label="Scrolled" value={`${t.avgScroll}%`} note="of the page, on average" />
            <Stat label="Clicks" value={t.clicks} note={`${t.clickRate}% of views had a click`} />
            <Stat label="WhatsApp or call" value={t.contacts} note={`${t.contactRate}% of views`} />
            <Stat label="Left the site" value={`${t.leftRate}%`} note="opened no other page after it" />
          </div>
          <Panel title="Sections of this page" note="How many views reached each section, how long people stayed, and the lowest section they got to.">
            <Sections sections={data.sections} views={t.views} />
          </Panel>
          <Panel title="Clicks on this page" note="Links and buttons, most clicked first."><Clicks actions={data.actions} /></Panel>
          {data.fields.length > 0 && (
            <Panel title="Form boxes" note="Which boxes people opened, and which was the last one they opened. What they typed is never recorded.">
              <Fields fields={data.fields} />
            </Panel>
          )}
          <div className="grid items-start gap-5 lg:grid-cols-2">
            <Panel title="How far they scrolled" note="Views that reached this part of the page">
              <BarList rows={data.scroll.map((s) => ({ name: s.depth === 100 ? "The end of the page" : `${s.depth}% of the page`, rate: s.rate, value: `${s.rate}%` }))} />
            </Panel>
            <Panel title="Where they went next" note="The next page they opened on this website">
              {data.nextPages.length ? <BarList rows={shares(data.nextPages, pageLabel)} /> : <Nothing>Nobody opened another page after this one.</Nothing>}
            </Panel>
          </div>
          {data.daily.length > 1 && <Panel title="Page views each day"><DailyChart daily={data.daily} /></Panel>}
          <Panel title="Latest visits" note="Open a visit to follow everything that visitor did on the website."><RecentVisits recent={data.recent} /></Panel>
        </>
      )}
    </div>
  );
}

// period, page and reload come from SiteAnalytics, which also has the period buttons
export default function PageInteraction({ period, page, onOpen, reload, onReload }) {
  const [device, setDevice] = useState("");
  const [source, setSource] = useState("");
  const [staff, setStaff] = useState(false);
  const [sources, setSources] = useState([]);
  // Every source seen so far stays in the list, also while one is chosen
  const addSources = React.useCallback((names) => setSources((old) => [...new Set([...old, ...names])].sort()), []);
  const query = new URLSearchParams({ period, ...(device && { device }), ...(source && { source }), ...(staff && { staff: "1" }) }).toString();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <select aria-label="Device" value={device} onChange={(e) => setDevice(e.target.value)} className={FIELD}>
          <option value="">All devices</option>
          {["Mobile", "Tablet", "Desktop"].map((d) => <option key={d}>{d}</option>)}
        </select>
        <select aria-label="Source" value={source} onChange={(e) => setSource(e.target.value)} className={FIELD}>
          <option value="">All sources</option>
          {sources.map((s) => <option key={s}>{s}</option>)}
        </select>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <input type="checkbox" checked={staff} onChange={(e) => setStaff(e.target.checked)} className="h-4 w-4 accent-indigo-600" />
          Include our own visits
        </label>
      </div>
      {page
        ? <PageDetail key={page} page={page} query={query} reload={reload} retry={onReload} onBack={() => onOpen("")} />
        : <Overview query={query} reload={reload} retry={onReload} onOpen={onOpen} onSources={addSources} />}
    </div>
  );
}
