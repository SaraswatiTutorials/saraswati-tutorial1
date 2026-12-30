import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CalendarCheck, CheckCircle2, Clock, FileText, MessagesSquare, Paperclip, RefreshCw, RotateCcw, Search } from "lucide-react";
import { API_BASE } from "../../config";

// Human interaction (backend utils/humanInteraction.js, GET /api/human-interaction):
//   slots    green: a parent chose a tutor; both people's numbers and details
//   files    red: a tutor or parent sent us a screenshot or a PDF on WhatsApp
//   floods   red: 4+ messages in a row from somebody, and nothing from us since
//   referrals red: a tutor chose "Verify via Referrals" and sent no screenshot in 24 hours
//   checked  files somebody has looked at
export const HUMAN_TABS = [
  { key: "slots", page: "humanSlots", label: "Tutor chosen", icon: CalendarCheck, tone: "green", hint: "A parent chose a tutor. Both numbers, until the student is enrolled." },
  { key: "files", page: "humanFiles", label: "Files sent", icon: Paperclip, tone: "red", hint: "A tutor or parent sent us a screenshot or a PDF on WhatsApp." },
  { key: "floods", page: "humanFloods", label: "No reply (4+)", icon: MessagesSquare, tone: "red", hint: "4 or more messages in a row, and we have not written back." },
  { key: "referrals", page: "humanReferrals", label: "Referral, no screenshot", icon: Clock, tone: "red", hint: "Tapped “Verify via Referrals” and sent no screenshot in 24 hours." },
  { key: "checked", page: "humanChecked", label: "Files checked", icon: CheckCircle2, hint: "Files somebody has already looked at." },
];

const REFRESH_MS = 60 * 1000;
const auth = () => ({ Authorization: `Bearer ${localStorage.getItem("adminToken")}` });
const IST = { timeZone: "Asia/Kolkata" };
const fmt = (d) =>
  d ? new Date(d).toLocaleString("en-IN", { ...IST, day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";
const dayOf = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { ...IST, weekday: "short", day: "numeric", month: "short" }) : "");
const timeOf = (d) => (d ? new Date(d).toLocaleTimeString("en-IN", { ...IST, hour: "numeric", minute: "2-digit" }).toUpperCase() : "");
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

/* ---------- small shared pieces ---------- */

const BTN = "inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800";

function CallButtons({ phone }) {
  const d = digits(phone);
  if (!d) return null;
  return (
    <span className="inline-flex gap-1.5">
      <a className={BTN} href={`tel:+91${d}`}>Call</a>
      <a className={BTN} href={`https://wa.me/91${d}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
    </span>
  );
}

const TONE = {
  green: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  amber: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  red: "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300",
  grey: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
};
const Tag = ({ tone = "grey", children }) => (
  <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${TONE[tone]}`}>{children}</span>
);
const join = (...parts) => parts.filter(Boolean).join(" · ");
const Label = ({ children }) => <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{children}</p>;

/** A list section: a coloured title strip, then rows with a coloured left edge. */
const EDGE = { green: "border-l-emerald-500", amber: "border-l-amber-400", red: "border-l-rose-500", grey: "border-l-slate-300 dark:border-l-slate-600" };
const STRIP = { green: "bg-emerald-50/70 dark:bg-emerald-500/5", amber: "bg-amber-50/70 dark:bg-amber-500/5", red: "bg-rose-50/70 dark:bg-rose-500/5", grey: "bg-slate-50 dark:bg-slate-800/40" };
function Group({ title, text, count, tone, children }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <header className={`flex flex-wrap items-baseline gap-x-3 gap-y-0.5 border-b border-slate-200 px-4 py-3 sm:px-5 dark:border-slate-800 ${STRIP[tone]}`}>
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
        <span className="text-sm font-semibold tabular-nums text-slate-500">{count}</span>
        {text && <span className="text-xs text-slate-500">{text}</span>}
      </header>
      <ul className={`divide-y divide-slate-100 border-l-4 dark:divide-slate-800 ${EDGE[tone]}`}>{children}</ul>
    </section>
  );
}

/** Every row has the same three columns: when / who / what. */
const Row = ({ children }) => (
  <li className="grid gap-4 px-4 py-4 sm:px-5 lg:grid-cols-[190px_minmax(0,1fr)_minmax(0,1fr)] lg:gap-6">{children}</li>
);

/** The "when" column: a state label, a big day, a time and small lines under it. */
function WhenCell({ tag, day, time, lines = [] }) {
  return (
    <div className="min-w-0">
      {tag}
      {day ? (
        <>
          <p className="mt-2 text-base font-bold text-slate-900 dark:text-white">{day}</p>
          {time && <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{time}</p>}
        </>
      ) : null}
      {lines.filter(Boolean).map((l, i) => <p key={i} className={`${i ? "" : "mt-2 "}text-xs text-slate-500`}>{l}</p>)}
    </div>
  );
}

/** The "who" column: role, name, number with Call / WhatsApp, a few lines, tags, and "More details". */
function PersonCell({ role, name, phone, lines = [], tags = [], more = [] }) {
  const extra = more.filter(([, v]) => v);
  const shownTags = tags.filter(Boolean);
  return (
    <div className="min-w-0">
      <Label>{role}</Label>
      <p className="mt-0.5 truncate text-[15px] font-semibold text-slate-900 dark:text-white" title={name}>{name || "(no name)"}</p>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium tabular-nums text-slate-700 dark:text-slate-200">{phone || "No number"}</span>
        <CallButtons phone={phone} />
      </div>
      {lines.some(Boolean) && (
        <div className="mt-2 space-y-0.5 text-sm text-slate-600 dark:text-slate-300">
          {lines.filter(Boolean).map((l, i) => <p key={i} className="break-words">{l}</p>)}
        </div>
      )}
      {shownTags.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{shownTags.map((t, i) => <React.Fragment key={i}>{t}</React.Fragment>)}</div>}
      {extra.length > 0 && (
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer select-none text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400">More details</summary>
          <dl className="mt-1.5 grid grid-cols-[max-content_minmax(0,1fr)] gap-x-3 gap-y-1 rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/60">
            {extra.map(([k, v]) => (
              <React.Fragment key={k}>
                <dt className="text-slate-500 dark:text-slate-400">{k}</dt>
                <dd className="break-words text-slate-800 dark:text-slate-100">{v}</dd>
              </React.Fragment>
            ))}
          </dl>
        </details>
      )}
    </div>
  );
}

/** Who sent a message, from the records (tutor or parent), as a person cell. */
function SenderCell({ person, phone }) {
  const role = !person ? "Not in our records" : person.who === "tutor" ? join("Tutor", person.code) : join("Parent", person.requirementId);
  return (
    <PersonCell
      role={role}
      name={person?.name || "Unknown person"}
      phone={phone}
      tags={[person?.who === "parent" && person.status ? <Tag>{person.status}</Tag> : null]}
    />
  );
}

const Quote = ({ children }) => (
  <p className="mt-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-sm text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">“{children}”</p>
);

/* ---------- green: tutor chosen ---------- */

const TUTOR_STATUS = {
  partial: ["Partial form", "amber"],
  approved: ["Approved", "green"],
  pending: ["Waiting for approval", "amber"],
  rejected: ["Rejected", "red"],
};
const SLOT_TONE = { confirmed: "green", picked: "amber", busy: "red", chosen: "grey" };
const SLOT_GROUPS = [
  { key: "upcoming", title: "Upcoming demos", text: "Soonest first.", tone: "green" },
  { key: "nodate", title: "No demo time yet", text: "Newest pick first.", tone: "green" },
  { key: "past", title: "Demo day passed, not enrolled yet", text: "Follow up with both.", tone: "amber" },
];

function SlotRow({ slot }) {
  const { parent: p, tutor: t, state } = slot;
  const students = p.students || [];
  const studentLines = students.slice(0, 2).map((x) => join(x.name, x.grade ? `Class ${x.grade}` : "", x.board, x.subjects));
  if (students.length > 2) studentLines.push(`+ ${students.length - 2} more`);
  const fee = p.fee ? `₹${Number(p.fee).toLocaleString("en-IN")}/month${p.plan ? ` (${p.plan})` : ""}` : p.plan;
  const status = TUTOR_STATUS[t.status];
  return (
    <Row>
      <WhenCell
        tag={<Tag tone={SLOT_TONE[state.key] || "grey"}>{state.label}</Tag>}
        day={state.day}
        time={state.time}
        lines={[join(p.requirementId, p.status), slot.chosenAt && `Tutor chosen ${fmt(slot.chosenAt)}`]}
      />
      <PersonCell
        role="Parent"
        name={p.name}
        phone={p.whatsapp || p.phone}
        lines={[...studentLines, p.area, join(p.mode, p.schedule, p.timing), fee]}
        more={[["Phone", p.whatsapp ? p.phone : ""], ["Address", p.address], ["Tutor wanted", p.tutorGender], ["Note", p.note]]}
      />
      <PersonCell
        role={`Tutor${slot.choice ? ` · option ${slot.choice}` : ""}`}
        name={t.name}
        phone={t.whatsapp || t.phone}
        lines={[join(t.code, t.gender, t.experience ? `${t.experience} experience` : ""), t.area, join(t.qualification, t.occupation)]}
        tags={[
          status && <Tag tone={status[1]}>{status[0]}</Tag>,
          t.found && <Tag tone={t.agreementSigned ? "green" : "grey"}>{t.agreementSigned ? "Agreement signed" : "Agreement not signed"}</Tag>,
          !t.found && <Tag tone="red">Tutor record not found</Tag>,
        ]}
        more={[["Phone", t.whatsapp ? t.phone : ""], ["Teaches", t.mode]]}
      />
    </Row>
  );
}

/* ---------- red: files sent ---------- */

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
    <Row>
      <WhenCell
        tag={group.done ? <Tag tone="green">Checked</Tag> : <Tag tone="red">{count} {count === 1 ? "file" : "files"} sent</Tag>}
        day={dayOf(group.lastAt)}
        time={timeOf(group.lastAt)}
        lines={[group.done && join(`Checked ${fmt(group.doneAt)}`, group.doneBy && `by ${group.doneBy}`)]}
      />
      <SenderCell person={group.person} phone={group.phone || group.number} />
      <div className="min-w-0">
        <Label>Files</Label>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {group.messages.flatMap((m) => m.files.map((f) => (
            <button key={f.id} type="button" title={f.name} onClick={() => openFile(f.id, setError)} className={BTN}>
              <FileText className="h-3.5 w-3.5" /> {FILE_LABEL[f.kind] || "File"} · {fmt(m.at)}
            </button>
          )))}
        </div>
        {said.map((t, i) => <Quote key={i}>{t}</Quote>)}
        {group.done ? (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {group.note && <p className="text-sm text-slate-600 dark:text-slate-300">Note: {group.note}</p>}
            <button type="button" disabled={busy} onClick={() => onMark(ids, false)} className={BTN}>
              <RotateCcw className="h-3.5 w-3.5" /> Open again
            </button>
          </div>
        ) : (
          <div className="mt-2 flex gap-1.5">
            <input
              value={note}
              maxLength={1000}
              onChange={(e) => setNote(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") onMark(ids, true, note); }}
              aria-label="Note"
              placeholder="Note: fee receipt, ID, marks…"
              className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button type="button" disabled={busy} onClick={() => onMark(ids, true, note)} className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
              <CheckCircle2 className="h-3.5 w-3.5" /> Checked
            </button>
          </div>
        )}
      </div>
    </Row>
  );
}

/* ---------- red: 4+ messages, no reply ---------- */

function FloodRow({ flood, days }) {
  return (
    <Row>
      <div className="min-w-0">
        <Tag tone="red">No reply</Tag>
        <p className="mt-2 flex items-baseline gap-1.5 text-rose-600 dark:text-rose-400">
          <span className="text-2xl font-extrabold tabular-nums">{flood.count}</span>
          <span className="text-sm font-semibold">messages</span>
        </p>
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200">Last {fmt(flood.lastAt)}</p>
        <p className="mt-2 text-xs text-slate-500">First {fmt(flood.firstAt)}</p>
        <p className="text-xs text-slate-500">{flood.lastOutAt ? `We last wrote ${fmt(flood.lastOutAt)}` : `We have not written in ${days} days`}</p>
      </div>
      <SenderCell person={flood.person} phone={flood.phone} />
      <div className="min-w-0">
        <Label>Last messages</Label>
        {(flood.texts || []).filter(Boolean).length
          ? flood.texts.filter(Boolean).map((t, i) => <Quote key={i}>{t}</Quote>)
          : <p className="mt-1.5 text-sm text-slate-500">No text (pictures or voice notes).</p>}
      </div>
    </Row>
  );
}

/* ---------- red: chose referrals, no screenshot in 24 hours ---------- */

const waited = (d) => {
  const h = Math.floor((Date.now() - new Date(d)) / 3600000);
  return h < 48 ? `${h} hours` : `${Math.floor(h / 24)} days`;
};

function ReferralRow({ row, onMark, busy }) {
  const [note, setNote] = useState(row.note || "");
  return (
    <Row>
      <WhenCell
        tag={row.done ? <Tag tone="green">Done</Tag> : <Tag tone="red">No screenshot in {waited(row.chosenAt)}</Tag>}
        day={dayOf(row.chosenAt)}
        time={timeOf(row.chosenAt)}
        lines={["Chose referrals at this time", row.done && join(`Done ${fmt(row.doneAt)}`, row.doneBy && `by ${row.doneBy}`)]}
      />
      <SenderCell person={row.person} phone={row.phone} />
      <div className="min-w-0">
        <Label>Follow up</Label>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {row.willComplete && <Tag tone="amber">Tapped “I'll Complete”</Tag>}
          {row.sendFailed && <Tag tone="red">Referral message did not reach them</Tag>}
        </div>
        {(row.texts || []).map((t, i) => <Quote key={i}>{t}</Quote>)}
        {row.done ? (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {row.note && <p className="text-sm text-slate-600 dark:text-slate-300">Note: {row.note}</p>}
            <button type="button" disabled={busy} onClick={() => onMark(row.key, false)} className={BTN}>
              <RotateCcw className="h-3.5 w-3.5" /> Open again
            </button>
          </div>
        ) : (
          <div className="mt-2 flex gap-1.5">
            <input
              value={note}
              maxLength={1000}
              onChange={(e) => setNote(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") onMark(row.key, true, note); }}
              aria-label="Note"
              placeholder="Note: called, will send today…"
              className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button type="button" disabled={busy} onClick={() => onMark(row.key, true, note)} className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
              <CheckCircle2 className="h-3.5 w-3.5" /> Done
            </button>
          </div>
        )}
      </div>
    </Row>
  );
}

function Empty({ title, text }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center text-slate-500 dark:border-slate-800 dark:bg-slate-900">
      <CheckCircle2 className="mb-1 h-8 w-8 text-slate-300 dark:text-slate-600" />
      <b className="text-slate-700 dark:text-slate-200">{title}</b>
      {text && <span className="text-sm">{text}</span>}
    </div>
  );
}

const Banner = ({ tone, children }) => {
  const cls = {
    red: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300",
    green: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
    amber: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
  }[tone];
  return <div className={`mb-4 rounded-xl border px-4 py-3 text-sm ${cls}`}>{children}</div>;
};

const ICON_TONE = {
  green: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  red: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
  grey: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};

const COUNT_TONE = {
  green: "bg-emerald-600 text-white",
  red: "bg-rose-600 text-white",
  grey: "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200",
};

/** The menus inside the page, each with its count. */
function PageTabs({ current, counts, onTab }) {
  return (
    <nav aria-label="Human interaction" className="mb-5 flex flex-wrap gap-2">
      {HUMAN_TABS.map((t) => {
        const on = t.key === current;
        const n = counts?.[t.key] || 0;
        return (
          <button
            key={t.key}
            type="button"
            aria-current={on ? "page" : undefined}
            onClick={() => onTab(t.page)}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${on
              ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-500/15 dark:text-indigo-200"
              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"}`}
          >
            <t.icon className="h-4 w-4" /> {t.label}
            {n > 0 && <span className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none tabular-nums ${COUNT_TONE[t.tone || "grey"]}`}>{n}</span>}
          </button>
        );
      })}
    </nav>
  );
}

/** What still needs somebody, for the badge on the one menu entry. */
export const humanRed = (counts) => HUMAN_TABS.filter((t) => t.tone === "red").reduce((n, t) => n + (counts?.[t.key] || 0), 0);

export default function HumanInteraction({ tab = "slots", onTab, state }) {
  const { data, error: loadError, loading, reload } = state;
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const current = HUMAN_TABS.find((t) => t.key === tab) || HUMAN_TABS[0];
  const total = data?.counts?.[current.key] || 0;

  const match = useCallback((...parts) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const n = q.replace(/\D/g, "");
    return parts.some((x) => String(x || "").toLowerCase().includes(q) || (n.length >= 4 && String(x || "").replace(/\D/g, "").includes(n)));
  }, [query]);

  const save = async (path, change, done) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch(`${API_BASE}/human-interaction/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...auth() },
        body: JSON.stringify({ ...change, done }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || body.ok === false) throw new Error(body.reason || body.message || "Not saved.");
      setNotice(!done ? "Opened again." : path === "files" ? "Marked checked." : "Marked done.");
      await reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const mark = (ids, done, note = "") => save("files", { ids, note }, done);
  const markReferral = (key, done, note = "") => save("referrals", { key, note }, done);

  const shown = useMemo(() => {
    if (!data) return [];
    if (tab === "slots") return (data.slots || []).filter((s) => match(s.parent.name, s.parent.phone, s.parent.whatsapp, s.parent.requirementId, s.parent.area, s.tutor.name, s.tutor.phone, s.tutor.code));
    if (tab === "floods") return (data.floods || []).filter((f) => match(f.phone, f.person?.name, f.person?.code, f.person?.requirementId));
    if (tab === "referrals") return (data.referrals || []).filter((r) => match(r.phone, r.name, r.person?.name, r.person?.code));
    return (tab === "checked" ? data.checked || [] : data.files || []).filter((g) => match(g.phone, g.number, g.person?.name, g.person?.code, g.person?.requirementId));
  }, [data, tab, match]);

  const searching = !!query.trim();
  const days = data?.lookBackDays || 30;
  let body;
  if (!data) {
    body = <div className="p-10 text-center text-sm text-slate-500">{loading ? "Loading…" : "Nothing loaded yet."}</div>;
  } else if (!shown.length) {
    const empty = {
      slots: ["No open slots", "When a parent chooses a tutor, both show here."],
      files: ["No new files", "Screenshots and PDFs from tutors and parents show here."],
      floods: ["Nobody is waiting", `Nobody wrote ${data.floodAt || 4} or more messages in a row without an answer.`],
      referrals: data.error ? ["Could not check right now", "It tries again every minute."] : ["Nobody is late", "Tutors who chose referrals and sent no screenshot in 24 hours show here."],
      checked: ["Nothing checked yet", ""],
    }[tab];
    body = searching ? <Empty title="Nothing found" text="Try another name or number." /> : <Empty title={empty[0]} text={empty[1]} />;
  } else if (tab === "slots") {
    body = (
      <div className="space-y-5">
        {SLOT_GROUPS.map((g) => {
          const rows = shown.filter((s) => (s.group || "nodate") === g.key);
          return rows.length ? (
            <Group key={g.key} title={g.title} text={g.text} count={rows.length} tone={g.tone}>
              {rows.map((s) => <SlotRow key={s.id} slot={s} />)}
            </Group>
          ) : null;
        })}
      </div>
    );
  } else if (tab === "floods") {
    body = (
      <Group title="Waiting for our reply" text="Most messages first. Any message from us clears it." count={shown.length} tone="red">
        {shown.map((f) => <FloodRow key={f.phone} flood={f} days={days} />)}
      </Group>
    );
  } else if (tab === "referrals") {
    const open = shown.filter((r) => !r.done);
    const done = shown.filter((r) => r.done);
    body = (
      <div className="space-y-5">
        {open.length > 0 && (
          <Group title="Needs a call" text="Longest wait first. A screenshot from the tutor clears it." count={open.length} tone="red">
            {open.map((r) => <ReferralRow key={r.key} row={r} onMark={markReferral} busy={busy} />)}
          </Group>
        )}
        {done.length > 0 && (
          <Group title="Done" count={done.length} tone="grey">
            {done.map((r) => <ReferralRow key={r.key} row={r} onMark={markReferral} busy={busy} />)}
          </Group>
        )}
      </div>
    );
  } else {
    const done = tab === "checked";
    body = (
      <Group title={done ? "Checked" : "Not checked yet"} text={done ? "Newest first." : "Open each file, add a note, then press Checked."} count={shown.length} tone={done ? "grey" : "red"}>
        {shown.map((g) => <FileRow key={`${g.phone}|${g.done}|${g.messages[0]?.id}`} group={g} onMark={mark} busy={busy} setError={setError} />)}
      </Group>
    );
  }

  return (
    <div className="animate-slideFade">
      <PageTabs current={current.key} counts={data?.counts} onTab={(page) => { setError(""); setNotice(""); onTab(page); }} />
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${ICON_TONE[current.tone || "grey"]}`}>
            <current.icon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="flex items-baseline gap-2 text-xl font-bold text-slate-900 dark:text-slate-100">
              {current.label}
              {data && <span className="text-base font-semibold tabular-nums text-slate-400">{total}</span>}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">{current.hint}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 lg:w-64 lg:flex-none dark:border-slate-700 dark:bg-slate-900">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, number, ID"
              aria-label="Search"
              className="min-w-0 flex-1 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
            />
          </label>
          <button
            type="button"
            onClick={() => reload(true)}
            disabled={loading}
            className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> {loading ? "Checking…" : "Check now"}
          </button>
        </div>
      </div>

      {(error || loadError) && <Banner tone="red">{error || loadError}</Banner>}
      {notice && <Banner tone="green">{notice}</Banner>}
      {data?.error && <Banner tone="amber">WhatsApp messages could not be read right now ({data.error}). It tries again every minute.</Banner>}

      {body}

      {data && (
        <p className="mt-3 text-xs text-slate-500">
          Updated {fmt(data.readAt)} · WhatsApp of the last {days} days · refreshes every minute
        </p>
      )}
    </div>
  );
}
