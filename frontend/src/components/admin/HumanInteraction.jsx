import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CalendarCheck, CheckCircle2, FileText, MessagesSquare, Paperclip, RefreshCw, RotateCcw, Search } from "lucide-react";
import { API_BASE } from "../../config";

// Human interaction (backend utils/humanInteraction.js, GET /api/human-interaction):
//   slots    green: a parent chose a tutor; both people's numbers and details
//   files    red: a tutor or parent sent us a screenshot or a PDF on WhatsApp
//   floods   red: 4+ messages in a row from somebody, and nothing from us since
//   checked  files somebody has looked at
export const HUMAN_TABS = [
  { key: "slots", page: "humanSlots", label: "Slots: tutor chosen", icon: CalendarCheck, tone: "green" },
  { key: "files", page: "humanFiles", label: "Sent screenshot / PDF", icon: Paperclip, tone: "red" },
  { key: "floods", page: "humanFloods", label: "4+ messages, no reply", icon: MessagesSquare, tone: "red" },
  { key: "checked", page: "humanChecked", label: "Files checked", icon: CheckCircle2 },
];

const REFRESH_MS = 60 * 1000;
const auth = () => ({ Authorization: `Bearer ${localStorage.getItem("adminToken")}` });
const fmt = (d) =>
  d ? new Date(d).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";
const digits = (v) => {
  const d = String(v || "").replace(/\D/g, "");
  return d.length >= 10 ? d.slice(-10) : "";
};

/** The data and its counts, kept fresh every minute, for the menu badges and the page. */
export function useHumanInteraction(enabled = true) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);

  const load = useCallback(async (fresh = false) => {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/human-interaction${fresh ? "?fresh=1" : ""}`, { headers: auth() });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message || `Could not load (${res.status})`);
      setData(body);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    load();
    const timer = setInterval(() => { if (!document.hidden) load(); }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [enabled, load]);

  return { data, error, loading, reload: load };
}

function CallButtons({ phone }) {
  const d = digits(phone);
  if (!d) return null;
  const cls = "inline-flex items-center rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800";
  return (
    <span className="inline-flex gap-1.5">
      <a className={cls} href={`tel:+91${d}`}>Call</a>
      <a className={cls} href={`https://wa.me/91${d}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
    </span>
  );
}

function WhoTag({ person }) {
  if (!person) return <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">Not in our records</span>;
  const tutor = person.who === "tutor";
  return (
    <>
      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tutor ? "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300" : "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300"}`}>
        {tutor ? "Tutor" : "Parent"}
      </span>
      {(person.code || person.requirementId) && <span className="text-xs text-slate-500">{person.code || person.requirementId}</span>}
    </>
  );
}

function Details({ rows }) {
  return (
    <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
      {rows.filter(([, v]) => v).map(([k, v]) => (
        <React.Fragment key={k}>
          <dt className="text-slate-500 dark:text-slate-400">{k}</dt>
          <dd className="whitespace-pre-line break-words text-slate-800 dark:text-slate-100">{v}</dd>
        </React.Fragment>
      ))}
    </dl>
  );
}

function Person({ title, name, phone, rows }) {
  return (
    <section className="min-w-0 p-4">
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">{title}</h3>
      <p className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">{name || "(no name)"}</p>
      <div className="my-2 flex flex-wrap items-center gap-2">
        <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-100">{phone || "no number"}</span>
        <CallButtons phone={phone} />
      </div>
      <Details rows={rows} />
    </section>
  );
}

const TUTOR_STATUS = { partial: "Partial (short form)", approved: "Approved", pending: "Waiting for approval", rejected: "Rejected" };

function SlotCard({ slot }) {
  const { parent: p, tutor: t, state } = slot;
  const students = (p.students || []).map((s) => [s.name, s.grade ? `Class ${s.grade}` : "", s.board, s.subjects].filter(Boolean).join(" · ")).join("\n");
  return (
    <article className="overflow-hidden rounded-2xl border border-emerald-200 border-l-[5px] border-l-emerald-500 bg-white shadow-sm dark:border-emerald-900/60 dark:border-l-emerald-500 dark:bg-slate-900">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
        <CalendarCheck className="h-4 w-4" />
        <span>{state.label}</span>
        {state.when && <span>· {state.when}</span>}
        <span className="text-xs font-medium text-emerald-700/80 dark:text-emerald-300/80">{[p.requirementId, p.status].filter(Boolean).join(" · ")}</span>
      </header>
      <div className="grid divide-y divide-slate-100 dark:divide-slate-800 md:grid-cols-2 md:divide-x md:divide-y-0">
        <Person
          title="Parent"
          name={p.name}
          phone={p.whatsapp || p.phone}
          rows={[
            ["Phone", p.whatsapp ? p.phone : ""],
            ["Students", students],
            ["Area", [p.area, p.pincode].filter(Boolean).join(" ")],
            ["Address", p.address],
            ["Mode", p.mode],
            ["Tutor wanted", p.tutorGender],
            ["Timing", p.timing],
            ["Classes", p.schedule],
            ["Plan", [p.plan, p.fee ? `₹${Number(p.fee).toLocaleString("en-IN")}/month` : ""].filter(Boolean).join(", ")],
            ["Note", p.note],
          ]}
        />
        <Person
          title={`Tutor${slot.choice ? ` · option ${slot.choice}` : ""}`}
          name={t.name}
          phone={t.whatsapp || t.phone}
          rows={[
            ["Tutor ID", t.code],
            ["Phone", t.whatsapp ? t.phone : ""],
            ["Gender", t.gender],
            ["Area", t.area],
            ["Qualification", t.qualification],
            ["Experience", t.experience],
            ["Work", t.occupation],
            ["Teaches", t.mode],
            ["Profile", TUTOR_STATUS[t.status] || ""],
            ["Agreement", t.found ? (t.agreementSigned ? "Signed" : "Not signed") : ""],
            ["Record", t.found ? "" : "Tutor record not found"],
          ]}
        />
      </div>
    </article>
  );
}

const FILE_LABEL = { pdf: "PDF", image: "Picture", document: "File" };

async function openFile(id, setError) {
  const tab = window.open("", "_blank");
  try {
    const res = await fetch(`${API_BASE}/human-interaction/file/${encodeURIComponent(id)}`, { headers: auth() });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      tab?.close();
      setError(body.reason || body.message || "The file could not be opened.");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    // Only pictures and PDFs open in a tab; anything else downloads (the server decides)
    if (blob.type === "application/octet-stream" || !tab) {
      tab?.close();
      const a = document.createElement("a");
      a.href = url;
      a.download = (/filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") || "") || [])[1] || "file";
      document.body.appendChild(a);
      a.click();
      a.remove();
    } else {
      tab.location = url;
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (err) {
    tab?.close();
    setError(`Could not reach the server: ${err.message}`);
  }
}

function FileRow({ group, onMark, busy, setError }) {
  const ids = group.messages.map((m) => m.id);
  const [note, setNote] = useState(group.note || "");
  const count = group.messages.reduce((n, m) => n + m.files.length, 0);
  const said = group.messages.map((m) => m.text).filter(Boolean).slice(0, 2);
  return (
    <li className={`flex flex-col gap-3 border-b border-l-[5px] border-b-slate-100 px-4 py-4 last:border-b-0 sm:flex-row sm:items-start dark:border-b-slate-800 ${group.done ? "border-l-emerald-500" : "border-l-rose-500"}`}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <b className="text-slate-900 dark:text-white">{group.person?.name || "Unknown person"}</b>
          <span className="text-sm tabular-nums text-slate-500">{group.phone || group.number}</span>
          <WhoTag person={group.person} />
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
          {group.done ? (
            <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
              Checked {fmt(group.doneAt)}{group.doneBy ? ` by ${group.doneBy}` : ""}
            </span>
          ) : (
            <span className="rounded-md bg-rose-50 px-2 py-0.5 font-semibold text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
              {count} {count === 1 ? "file" : "files"} sent
            </span>
          )}
          <span className="text-slate-500">Last {fmt(group.lastAt)}</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {group.messages.flatMap((m) => m.files.map((f) => (
            <button
              key={f.id}
              type="button"
              title={f.name}
              onClick={() => openFile(f.id, setError)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <FileText className="h-3.5 w-3.5" /> {FILE_LABEL[f.kind] || "File"} · {fmt(m.at)}
            </button>
          )))}
        </div>
        {said.map((t, i) => (
          <p key={i} className="mt-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-sm text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">“{t}”</p>
        ))}
        {group.done ? (
          group.note && <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">Note: {group.note}</p>
        ) : (
          <input
            value={note}
            maxLength={1000}
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") onMark(ids, true, note); }}
            aria-label="Note"
            placeholder="Note: what was it? (fee receipt, ID, marks…)"
            className="mt-2 w-full max-w-lg rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
        <CallButtons phone={group.phone} />
        {group.done ? (
          <button type="button" disabled={busy} onClick={() => onMark(ids, false)} className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200">
            <RotateCcw className="h-3.5 w-3.5" /> Open again
          </button>
        ) : (
          <button type="button" disabled={busy} onClick={() => onMark(ids, true, note)} className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
            <CheckCircle2 className="h-3.5 w-3.5" /> Checked
          </button>
        )}
      </div>
    </li>
  );
}

function FloodRow({ flood, days }) {
  return (
    <li className="flex flex-col gap-3 border-b border-l-[5px] border-b-slate-100 border-l-rose-500 px-4 py-4 last:border-b-0 sm:flex-row sm:items-start dark:border-b-slate-800">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
          <b className="text-slate-900 dark:text-white">{flood.person?.name || "Unknown person"}</b>
          <span className="text-sm tabular-nums text-slate-500">{flood.phone}</span>
          <WhoTag person={flood.person} />
        </div>
        <p className="mt-1.5 flex items-baseline gap-2 text-rose-600 dark:text-rose-400">
          <span className="text-2xl font-extrabold tabular-nums">{flood.count}</span>
          <span className="text-sm font-semibold">messages in a row, no reply from us</span>
        </p>
        <p className="text-xs text-slate-500">
          First {fmt(flood.firstAt)} · last {fmt(flood.lastAt)} · {flood.lastOutAt ? `we last wrote ${fmt(flood.lastOutAt)}` : `we have not written to them in ${days} days`}
        </p>
        {(flood.texts || []).filter(Boolean).map((t, i) => (
          <p key={i} className="mt-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-sm text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">“{t}”</p>
        ))}
      </div>
      <div className="flex sm:justify-end"><CallButtons phone={flood.phone} /></div>
    </li>
  );
}

function Empty({ title, text }) {
  return (
    <div className="flex flex-col items-center gap-1 px-6 py-14 text-center text-slate-500">
      <CheckCircle2 className="mb-1 h-8 w-8 text-slate-300 dark:text-slate-600" />
      <b className="text-slate-700 dark:text-slate-200">{title}</b>
      {text && <span className="text-sm">{text}</span>}
    </div>
  );
}

export default function HumanInteraction({ tab = "slots", onTab, state }) {
  const { data, error: loadError, loading, reload } = state;
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const counts = data?.counts || {};
  const current = HUMAN_TABS.find((t) => t.key === tab) || HUMAN_TABS[0];

  const match = useCallback((...parts) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const n = q.replace(/\D/g, "");
    return parts.some((x) => String(x || "").toLowerCase().includes(q) || (n.length >= 4 && String(x || "").replace(/\D/g, "").includes(n)));
  }, [query]);

  const mark = async (ids, done, note = "") => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`${API_BASE}/human-interaction/files`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...auth() },
        body: JSON.stringify({ ids, done, note }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || body.ok === false) throw new Error(body.reason || body.message || "Not saved.");
      setNotice(done ? "Marked checked." : "Opened again.");
      await reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const shown = useMemo(() => {
    if (!data) return [];
    if (tab === "slots") return (data.slots || []).filter((s) => match(s.parent.name, s.parent.phone, s.parent.whatsapp, s.parent.requirementId, s.parent.area, s.tutor.name, s.tutor.phone, s.tutor.code));
    if (tab === "floods") return (data.floods || []).filter((f) => match(f.phone, f.person?.name, f.person?.code, f.person?.requirementId));
    return (tab === "checked" ? data.checked || [] : data.files || []).filter((g) => match(g.phone, g.number, g.person?.name, g.person?.code, g.person?.requirementId));
  }, [data, tab, match]);

  const searching = !!query.trim();
  let body;
  if (!data) body = <div className="p-10 text-center text-sm text-slate-500">{loading ? "Loading…" : "Nothing loaded yet."}</div>;
  else if (tab === "slots") {
    body = shown.length
      ? <div className="grid gap-4 xl:grid-cols-2">{shown.map((s) => <SlotCard key={s.id} slot={s} />)}</div>
      : <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"><Empty title={searching ? "Nothing found" : "No open slots"} text={searching ? "Try another name or number." : "When a parent chooses a tutor, both show here until the student is enrolled."} /></div>;
  } else {
    body = (
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {shown.length ? (
          <ul>
            {tab === "floods"
              ? shown.map((f) => <FloodRow key={f.phone} flood={f} days={data.lookBackDays || 30} />)
              : shown.map((g) => <FileRow key={`${g.phone}|${g.done}|${g.messages[0]?.id}`} group={g} onMark={mark} busy={busy} setError={setError} />)}
          </ul>
        ) : tab === "floods" ? (
          <Empty title={searching ? "Nothing found" : "Nobody is waiting"} text={`Nobody wrote ${data.floodAt || 4} or more messages in a row without an answer.`} />
        ) : (
          <Empty title={searching ? "Nothing found" : tab === "checked" ? "Nothing checked yet" : "No new files"} text={tab === "checked" ? "" : "Screenshots and PDFs from tutors and parents show here."} />
        )}
      </div>
    );
  }

  return (
    <div className="animate-slideFade">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
            <current.icon className={`h-6 w-6 ${current.tone === "red" ? "text-rose-600" : current.tone === "green" ? "text-emerald-600" : "text-indigo-600"}`} />
            {current.label}
          </h2>
          <p className="mt-1 max-w-3xl text-sm text-slate-500 dark:text-slate-400">
            Green: a parent has chosen a tutor, with both people's numbers and details. Red: a tutor or parent sent us a file
            (a screenshot or a PDF), or wrote {data?.floodAt || 4} or more messages in a row that nobody has answered. The count goes up with
            every new message until we write back.
          </p>
        </div>
        <button
          type="button"
          onClick={() => reload(true)}
          disabled={loading}
          className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> {loading ? "Checking…" : "Check now"}
        </button>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {HUMAN_TABS.map((t) => {
          const n = counts[t.key] || 0;
          const on = t.key === tab;
          return (
            <button
              key={t.key}
              type="button"
              aria-pressed={on}
              onClick={() => onTab?.(t.page)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold transition ${
                on ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              {t.label}
              <span className={`rounded-full px-1.5 text-xs font-bold ${n && t.tone === "red" ? "bg-rose-600 text-white" : n && t.tone === "green" ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>{n}</span>
            </button>
          );
        })}
        <label className="ml-auto flex min-w-[220px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 dark:border-slate-700 dark:bg-slate-900">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, number, ID"
            aria-label="Search"
            className="min-w-0 flex-1 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
          />
        </label>
      </div>

      {(error || loadError) && <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">{error || loadError}</div>}
      {notice && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">{notice}</div>}
      {data?.error && <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">Some of it could not be read; it tries again on the next refresh: {data.error}</div>}

      {body}

      {data && (
        <p className="mt-3 text-xs text-slate-500">
          Read {fmt(data.readAt)}. WhatsApp messages of the last {data.lookBackDays || 30} days, from Odoo. Any message from us (typed or automatic) clears the count. Refreshes every minute.
        </p>
      )}
    </div>
  );
}
