import { useState } from "react";
import { Check, Copy } from "lucide-react";
import qrcode from "qrcode-generator";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { API_BASE } from "../../config";
import { SITE_URL } from "../../seo/site";
import { copyText } from "../../utils/copyText";
import { CARD, CsvButton, FIELD, FOCUS, Nothing, Panel, Problem, Stat, TD, TH, downloadCsv, shortDay, useLoad, useThemeMode } from "./analyticsParts";

// Insights → Google Reviews: the review links, who opened them, who went on to Google, and how
// many reviews the Google profile gained. Data: GET /api/review-funnel/stats.

const PERIODS = [["today", "Today"], ["7d", "7 days"], ["30d", "30 days"], ["90d", "90 days"]];
const PRIMARY = `inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 ${FOCUS}`;
const title = (name) => (name === "direct" ? "Plain link (/review)" : name.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase()));
const cleanName = (v) => v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);

function LinkMaker() {
  const [name, setName] = useState("whatsapp");
  const [copied, setCopied] = useState("");
  const slug = cleanName(name);
  const url = `${SITE_URL}${slug && slug !== "direct" ? `/r/${slug}` : "/review"}`;
  const message = `Thank you for learning with Saraswati Tutorials. If you have a minute, please share your honest experience on Google: ${url}`;
  const copy = async (what, text) => setCopied((await copyText(text)) ? what : "failed");
  const code = qrcode(0, "M");
  code.addData(url);
  code.make();
  const svg = code.createSvgTag({ cellSize: 8, margin: 32, scalable: true });
  const download = () => {
    const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })), download: `review-qr-${slug || "link"}.svg` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  const button = (what, label, text) => (
    <button type="button" onClick={() => copy(what, text)} className={`${FIELD} inline-flex cursor-pointer items-center gap-2 font-medium`}>
      {copied === what ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied === what ? "Copied" : label}
    </button>
  );
  return (
    <Panel title="Your review link" note="Use a different name for each place you share it, and each is counted on its own.">
      <div className="flex flex-col gap-5 p-4 sm:flex-row sm:p-5">
        <div className="min-w-0 flex-1 space-y-3">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Where will you share it?
            <input value={name} onChange={(e) => { setName(e.target.value); setCopied(""); }} placeholder="parents, teachers, qr" className={`${FIELD} mt-1.5 block w-full max-w-sm`} />
          </label>
          <p className="break-all text-base font-semibold text-slate-900 dark:text-white">{url}</p>
          <div className="flex flex-wrap gap-2">
            {button("link", "Copy link", url)}
            {button("message", "Copy WhatsApp message", message)}
            <button type="button" onClick={download} className={`${FIELD} cursor-pointer font-medium`}>Download QR code</button>
          </div>
          {copied === "failed" && <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">Could not copy. Select the link above and copy it.</p>}
        </div>
        <div role="img" aria-label={`QR code for ${url}`} className="h-36 w-36 shrink-0 overflow-hidden rounded-xl bg-white [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
      </div>
    </Panel>
  );
}

function CountForm({ onSaved, live }) {
  const [value, setValue] = useState("");
  const [state, setState] = useState({ busy: false, error: "", saved: false });
  const save = async (e) => {
    e.preventDefault();
    setState({ busy: true, error: "", saved: false });
    try {
      const res = await fetch(`${API_BASE}/review-funnel/count`, {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("adminToken")}` },
        body: JSON.stringify({ count: value.trim() === "" ? null : Number(value) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Could not save the number.");
      setValue("");
      setState({ busy: false, error: "", saved: true });
      onSaved();
    } catch (error) { setState({ busy: false, error: error.message, saved: false }); }
  };
  return (
    <form onSubmit={save} className="space-y-2">
      <label className="block text-sm font-medium text-slate-700 dark:text-slate-200" htmlFor="review-count">Reviews on your Google profile today</label>
      <div className="flex gap-2">
        <input id="review-count" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} placeholder={live ? String(live.count) : "128"} className={`${FIELD} w-28`} />
        <button type="submit" disabled={state.busy} className={PRIMARY}>{state.busy ? "Saving…" : "Save"}</button>
      </div>
      <p role="status" className={`text-sm ${state.error ? "text-rose-700 dark:text-rose-300" : "text-slate-500 dark:text-slate-400"}`}>{state.error || (state.saved ? "Saved." : "Save it once a week to see how many came in.")}</p>
    </form>
  );
}

function DailyChart({ daily }) {
  const { isDark } = useThemeMode();
  const lines = isDark ? [["opened", "Opened the link", "#338ced"], ["clicked", "Went to Google", "#e08a1e"]] : [["opened", "Opened the link", "#257de0"], ["clicked", "Went to Google", "#b85f00"]];
  return (
    <div className="px-2 pb-4 pt-3">
      <ul className="flex flex-wrap gap-4 px-3 text-sm text-slate-600 dark:text-slate-300">
        {lines.map(([key, label, color]) => <li key={key} className="flex items-center gap-2"><span className="h-0.5 w-4" style={{ background: color }} aria-hidden="true" />{label}</li>)}
      </ul>
      <div className="mt-2 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={daily} margin={{ top: 8, right: 28, left: -16, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={isDark ? "#1e293b" : "#e2e8f0"} />
            <XAxis dataKey="date" tickFormatter={shortDay} fontSize={12} tickLine={false} axisLine={false} stroke="#64748b" minTickGap={24} />
            <YAxis allowDecimals={false} fontSize={12} tickLine={false} axisLine={false} stroke="#64748b" />
            <Tooltip labelFormatter={shortDay} contentStyle={{ background: isDark ? "#0f172a" : "#fff", border: `1px solid ${isDark ? "#334155" : "#e2e8f0"}`, borderRadius: 12, fontSize: 13 }}
              labelStyle={{ color: isDark ? "#e2e8f0" : "#0f172a" }} itemStyle={{ color: isDark ? "#e2e8f0" : "#0f172a" }} />
            {lines.map(([key, label, color]) => <Area key={key} name={label} type="linear" dataKey={key} stroke={color} strokeWidth={2} fill={color} fillOpacity={0.08} dot={false} activeDot={{ r: 5 }} isAnimationActive={false} />)}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

const COLUMNS = [["opened", "Opened"], ["clicked", "Went to Google"], ["clickRate", "Share", (v) => `${v}%`], ["posted", "Say they posted"]];
function LinkTable({ rows }) {
  return (
    <div className="overflow-x-auto px-1 pb-2 sm:px-2">
      <table className="w-full min-w-[480px]">
        <thead><tr className="border-b border-slate-100 dark:border-slate-800">
          <th className={TH}>Link</th>
          {COLUMNS.map(([key, text]) => <th key={key} className={`${TH} text-right`}>{text}</th>)}
        </tr></thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {rows.map((r) => (
            <tr key={r.from}>
              <td className={`${TD} font-medium`}>{title(r.from)}</td>
              {COLUMNS.map(([key, , show = String]) => <td key={key} className={`${TD} text-right`}>{show(r[key])}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function gainedNote(g) {
  if (!g.current) return "Save today's number below to start";
  if (!g.since) return `${g.current.count} on Google now. Counting starts here`;
  return `${g.since.count} on ${shortDay(g.since.day)}, ${g.current.count} on ${shortDay(g.current.day)}`;
}

export default function GoogleReviews() {
  const [period, setPeriod] = useState("30d");
  const [reload, setReload] = useState(0);
  const again = () => setReload((n) => n + 1);
  const { data, error, loading } = useLoad(`/review-funnel/stats?period=${period}`, reload);
  const t = data?.totals;
  const g = data?.google;
  return (
    <div className="space-y-5">
      <div className={`${CARD} inline-flex flex-wrap gap-1 p-1`}>
        {PERIODS.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={period === key} onClick={() => setPeriod(key)}
            className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium ${FOCUS} ${period === key ? "bg-indigo-600 text-white" : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"}`}>{label}</button>
        ))}
      </div>
      {error && <Problem message={error} retry={again} />}
      {!data && !error && <div className={CARD}><Nothing>Loading…</Nothing></div>}
      {data && (
        <div className={`space-y-5 ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Stat label="Opened the link" value={t.opened} note="different people" />
            <Stat label="Went to Google" value={t.clicked} note={`${t.clickRate}% of those who opened`} />
            <Stat label="Say they posted" value={t.posted} note="their own answer on the page" />
            <Stat label="New reviews on Google" value={g.gained === null ? "–" : g.gained > 0 ? `+${g.gained}` : g.gained} note={gainedNote(g)} />
          </div>
          {t.opened > 0 && data.daily.length > 1 && <Panel title="Each day"><DailyChart daily={data.daily} /></Panel>}
        </div>
      )}
      <LinkMaker />
      {data && (
        <>
          <Panel title="By link" note="Which place you shared it works best."
            action={data.links.length > 0 && <CsvButton onClick={() => downloadCsv(`google-review-links-${period}`, [["Link", (r) => r.from], ...COLUMNS.map(([key, text]) => [key === "clickRate" ? "Share %" : text, (r) => r[key]])], data.links)} />}>
            {data.links.length ? <LinkTable rows={data.links} /> : <Nothing>Nobody has opened the link in this period yet. Copy it above and share it.</Nothing>}
          </Panel>
          <Panel title="Reviews live on Google" note="Google does not say which person or link a review came from, so this counts the whole profile.">
            <div className="grid gap-5 p-4 sm:grid-cols-2 sm:p-5">
              <CountForm onSaved={again} live={data.live} />
              <div>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">Saved numbers</p>
                {data.counts.length ? (
                  <ul className="mt-2 max-w-xs space-y-1.5 text-sm tabular-nums text-slate-600 dark:text-slate-300">
                    {data.counts.map((c) => <li key={c.day} className="flex justify-between gap-4"><span>{shortDay(c.day)}</span><span className="font-semibold">{c.count}</span></li>)}
                  </ul>
                ) : <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">None yet.</p>}
                {data.live && <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Google shows {data.live.count} now{data.live.rating ? `, rated ${data.live.rating}` : ""}.</p>}
              </div>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}
