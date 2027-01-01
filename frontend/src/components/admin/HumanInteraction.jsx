import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CalendarCheck, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, Clock, Download, FileText, GraduationCap, Image as ImageIcon, MessageCircle, MessagesSquare, Paperclip, Phone, RefreshCw, RotateCcw, Search, UserRound, X } from "lucide-react";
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
const NEWER_MS = 5 * 1000; // when the server says a newer answer is on its way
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
  const last = useRef("");

  // Only "Check now" and the first load show as loading: the refresh each minute is silent,
  // and an answer that is the same as the last one does not draw the dashboard again
  const load = useCallback(async (fresh = false) => {
    if (busy.current) return;
    busy.current = true;
    if (fresh || !last.current) setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/human-interaction${fresh ? "?fresh=1" : ""}`, { headers: auth() });
      const text = await res.text();
      let body = {};
      try { body = JSON.parse(text); } catch { /* not from our server */ }
      if (!res.ok || !body.counts) throw new Error(body.message || `Could not load (${res.status})`);
      if (text !== last.current) {
        last.current = text;
        setData(body);
      }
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

  useEffect(() => {
    if (!data?.refreshing) return undefined;
    const timer = setInterval(() => { if (!document.hidden) load(); }, NEWER_MS);
    return () => clearInterval(timer);
  }, [data?.refreshing, load]);

  return { data, error, loading, reload: load };
}

/* ---------- small shared pieces ---------- */

const BTN = "inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800";

const pretty = (phone) => { const d = digits(phone); return d ? `${d.slice(0, 5)} ${d.slice(5)}` : String(phone || ""); };

function CallButtons({ phone }) {
  const d = digits(phone);
  if (!d) return null;
  const cls = "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition";
  return (
    <span className="inline-flex gap-2">
      <a className={`${cls} border border-slate-300 text-slate-800 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800`} href={`tel:+91${d}`}><Phone className="h-4 w-4" /> Call</a>
      <a className={`${cls} bg-emerald-700 text-white hover:bg-emerald-800`} href={`https://wa.me/91${d}`} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" /> WhatsApp</a>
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
  <span className={`inline-block rounded-md px-2.5 py-1 text-xs font-bold ${TONE[tone]}`}>{children}</span>
);
const join = (...parts) => parts.filter(Boolean).join(" · ");
const Label = ({ children }) => <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{children}</p>;

/** A list section: a title line, then one card per row. */
const DOT = { green: "bg-emerald-500", amber: "bg-amber-400", red: "bg-rose-500", grey: "bg-slate-400" };
function Group({ title, text, count, tone, children }) {
  return (
    <section>
      <header className="mb-3 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
        <span className={`h-2.5 w-2.5 rounded-full ${DOT[tone]}`} aria-hidden="true" />
        <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
        <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-bold tabular-nums text-slate-700 dark:bg-slate-700 dark:text-slate-100">{count}</span>
        {text && <span className="text-sm text-slate-500 dark:text-slate-400">{text}</span>}
      </header>
      <ul className="space-y-2.5">{children}</ul>
    </section>
  );
}

/** One card. Closed it is one line: who, when it happened, state, small notes. Press it for the two halves with every detail. */
const EDGE = { green: "border-l-emerald-500 dark:border-l-emerald-500", amber: "border-l-amber-400 dark:border-l-amber-400", red: "border-l-rose-500 dark:border-l-rose-500", grey: "border-l-slate-300 dark:border-l-slate-600" };
function Card({ tone = "grey", title, tag, day, time, notes = [], children }) {
  const [open, setOpen] = useState(false);
  return (
    <li className={`overflow-hidden rounded-2xl border border-l-4 border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900 ${EDGE[tone]}`}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 sm:px-5 dark:hover:bg-slate-800 ${open ? "border-b border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60" : ""}`}
      >
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="min-w-0 break-words text-base font-bold text-slate-900 dark:text-white">{title}</span>
          {day && <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{day}{time && ` · ${time}`}</span>}
          {tag}
          <span className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600 lg:ml-auto dark:text-slate-300">
            {notes.filter(Boolean).map((n, i) => <span key={i}>{n}</span>)}
          </span>
        </span>
        <ChevronDown className={`h-5 w-5 shrink-0 text-slate-500 transition-transform dark:text-slate-300 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && <div className="grid divide-y divide-slate-200 lg:grid-cols-2 lg:divide-x lg:divide-y-0 dark:divide-slate-700">{children}</div>}
    </li>
  );
}
/** The name on a closed card, from our records or else the number. */
const senderName = (person, phone) => person?.name || pretty(phone) || "Unknown person";
const Half = ({ children }) => <div className="min-w-0 px-4 py-4 sm:px-5">{children}</div>;

const Chips = ({ items }) => (
  <span className="flex flex-wrap gap-1.5">
    {items.map((x, i) => <span key={i} className="rounded-md bg-slate-100 px-2 py-0.5 text-[13px] font-medium text-slate-800 dark:bg-slate-800 dark:text-slate-100">{x}</span>)}
  </span>
);

const WHO = {
  parent: [UserRound, "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300"],
  tutor: [GraduationCap, "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300"],
};

/** One person: who, their number with Call / WhatsApp, then every detail on its own labelled line. */
function PersonCell({ who, role, name, phone, tags = [], facts = [] }) {
  const [Icon, color] = WHO[who] || [UserRound, TONE.grey];
  const shown = facts.filter(([, v]) => v);
  const shownTags = tags.filter(Boolean);
  return (
    <Half>
      <div className="flex items-start gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${color}`}><Icon className="h-5 w-5" /></span>
        <div className="min-w-0">
          <Label>{role}</Label>
          <p className="break-words text-lg font-bold leading-snug text-slate-900 dark:text-white">{name || "(no name)"}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="text-base font-semibold tabular-nums text-slate-900 dark:text-white">{pretty(phone) || "No number"}</span>
        <CallButtons phone={phone} />
      </div>
      {shownTags.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{shownTags.map((t, i) => <React.Fragment key={i}>{t}</React.Fragment>)}</div>}
      {shown.length > 0 && (
        <dl className="mt-4 grid grid-cols-[92px_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm sm:grid-cols-[112px_minmax(0,1fr)]">
          {shown.map(([k, v], i) => (
            <React.Fragment key={i}>
              <dt className="text-slate-500 dark:text-slate-400">{k}</dt>
              <dd className="min-w-0 break-words font-medium text-slate-900 dark:text-slate-100">{v}</dd>
            </React.Fragment>
          ))}
        </dl>
      )}
    </Half>
  );
}

/** Who sent a message, from the records (tutor or parent), as a person cell. */
function SenderCell({ person, phone }) {
  const role = !person ? "Not in our records" : person.who === "tutor" ? join("Tutor", person.code) : join("Parent", person.requirementId);
  return (
    <PersonCell
      who={person?.who}
      role={role}
      name={person?.name || "Unknown person"}
      phone={phone}
      tags={[person?.who === "parent" && person.status ? <Tag>{person.status}</Tag> : null]}
    />
  );
}

const Quote = ({ children }) => (
  <p className="mt-2 break-words rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-800 dark:bg-slate-800 dark:text-slate-100">“{children}”</p>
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

/** Each student's name, class and subjects, as labelled lines. */
const studentFacts = (students) => students.flatMap((x, i) => {
  const subjects = String(x.subjects || "").split(",").map((v) => v.trim()).filter(Boolean);
  return [
    [students.length > 1 ? `Student ${i + 1}` : "Student", x.name],
    ["Class", join(x.grade, x.board)],
    ["Subjects", subjects.length > 0 && <Chips items={subjects} />],
  ];
});

function SlotRow({ slot }) {
  const { parent: p, tutor: t, state } = slot;
  const status = TUTOR_STATUS[t.status];
  return (
    <Card
      tone={slot.group === "past" ? "amber" : "green"}
      title={<>{p.name || "(no name)"} <span className="font-medium text-slate-500 dark:text-slate-400">with tutor</span> {t.name || "(no name)"}</>}
      tag={<Tag tone={SLOT_TONE[state.key] || "grey"}>{state.label}</Tag>}
      day={state.day}
      time={state.time}
      notes={[p.requirementId && <b>{p.requirementId}</b>, p.status, slot.chosenAt && `Tutor chosen ${fmt(slot.chosenAt)}`]}
    >
      <PersonCell
        who="parent"
        role="Parent"
        name={p.name}
        phone={p.whatsapp || p.phone}
        facts={[
          ["Other phone", p.whatsapp && pretty(p.phone)],
          ...studentFacts(p.students || []),
          ["Class type", p.mode],
          ["Schedule", p.schedule],
          ["Timing", p.timing],
          ["Fee", p.fee ? `₹${Number(p.fee).toLocaleString("en-IN")} / month` : ""],
          ["Plan", p.plan && <span className="capitalize">{p.plan}</span>],
          ["Tutor wanted", p.tutorGender],
          ["Area", p.area],
          ["Address", p.address],
          ["Note", p.note],
        ]}
      />
      <PersonCell
        who="tutor"
        role={`Tutor${slot.choice ? ` · option ${slot.choice}` : ""}`}
        name={t.name}
        phone={t.whatsapp || t.phone}
        tags={[
          status && <Tag tone={status[1]}>{status[0]}</Tag>,
          t.found && <Tag tone={t.agreementSigned ? "green" : "red"}>{t.agreementSigned ? "Agreement signed" : "Agreement not signed"}</Tag>,
          !t.found && <Tag tone="red">Tutor record not found</Tag>,
        ]}
        facts={[
          ["Other phone", t.whatsapp && pretty(t.phone)],
          ["Tutor ID", t.code],
          ["Gender", t.gender],
          ["Experience", t.experience],
          ["Qualification", t.qualification],
          ["Work", t.occupation],
          ["Teaches", t.mode],
          ["Area", t.area],
        ]}
      />
    </Card>
  );
}

/* ---------- red: files sent ---------- */

const FILE_LABEL = { pdf: "PDF", image: "Picture", document: "File" };

// The connection can drop for a moment (the server restarting after an update): tried again by itself
const RETRY_AFTER_MS = [1500, 4000];
async function getFile(id) {
  let res;
  for (let i = 0; ; i += 1) {
    res = await fetch(`${API_BASE}/human-interaction/file/${encodeURIComponent(id)}`, { headers: auth() }).catch(() => null);
    if ((res && ![502, 503, 504].includes(res.status)) || i === RETRY_AFTER_MS.length) break;
    await new Promise((done) => { setTimeout(done, RETRY_AFTER_MS[i]); });
  }
  if (!res) throw new Error("Could not reach the server. Check your internet, then try again.");
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.reason || body.message || "The file could not be opened.");
  }
  const name = (/filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") || "") || [])[1] || "file";
  return { blob: await res.blob(), name };
}

/** A PDF opens in a new tab; anything else downloads (the server decides). Pictures use PictureViewer. */
async function openFile(id, setError) {
  const tab = window.open("", "_blank");
  try {
    const { blob, name } = await getFile(id);
    const url = URL.createObjectURL(blob);
    if (blob.type === "application/octet-stream" || !tab) {
      tab?.close();
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } else {
      tab.location = url;
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (err) {
    tab?.close();
    setError(err.message);
  }
}

/** A picture in a popup on the same page. `pictures`: all of this person's, to step through. */
function PictureViewer({ title, pictures, start, onClose }) {
  const box = useRef(null);
  const [at, setAt] = useState(start);
  const [file, setFile] = useState(null); // { url, name } or { error }
  const [big, setBig] = useState(false);
  const [again, setAgain] = useState(0); // "Try again" pressed
  const picture = pictures[at];
  const many = pictures.length > 1;
  const step = (n) => setAt((i) => (i + n + pictures.length) % pictures.length);

  useEffect(() => { if (!box.current.open) box.current.showModal(); }, []);
  useEffect(() => {
    let gone = false;
    let url = "";
    setFile(null);
    setBig(false);
    getFile(picture.id).then(({ blob, name }) => {
      if (gone) return;
      url = URL.createObjectURL(blob);
      setFile({ url, name });
    }).catch((err) => { if (!gone) setFile({ error: err.message, retry: true }); });
    return () => { gone = true; if (url) URL.revokeObjectURL(url); };
  }, [picture.id, again]);

  const icon = "inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800";
  return (
    <dialog
      ref={box}
      aria-label={`Picture from ${title}`}
      onClose={onClose}
      onClick={(e) => { if (e.target === box.current) box.current.close(); }}
      onKeyDown={(e) => { if (many && e.key === "ArrowRight") step(1); if (many && e.key === "ArrowLeft") step(-1); }}
      className="m-auto w-[min(900px,calc(100vw-24px))] max-w-none overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl backdrop:bg-black/70 dark:border-slate-700 dark:bg-slate-900"
    >
      <div className="flex items-center gap-1 border-b border-slate-200 px-3 py-2 sm:px-4 dark:border-slate-700">
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-bold text-slate-900 dark:text-white">{title}</p>
          <p className="text-sm text-slate-600 dark:text-slate-300">{fmt(picture.at)}{many && ` · ${at + 1} of ${pictures.length}`}</p>
        </div>
        {many && <button type="button" aria-label="Previous picture" title="Previous" onClick={() => step(-1)} className={icon}><ChevronLeft className="h-5 w-5" /></button>}
        {many && <button type="button" aria-label="Next picture" title="Next" onClick={() => step(1)} className={icon}><ChevronRight className="h-5 w-5" /></button>}
        {file?.url && <a href={file.url} download={file.name} aria-label="Download picture" title="Download" className={icon}><Download className="h-5 w-5" /></a>}
        <button type="button" aria-label="Close" title="Close" onClick={() => box.current.close()} className={icon}><X className="h-5 w-5" /></button>
      </div>
      <div className={`h-[min(76dvh,820px)] overflow-auto bg-slate-100 dark:bg-slate-950 ${big ? "" : "flex items-center justify-center p-3"}`}>
        {!file && <p className="text-sm text-slate-600 dark:text-slate-300">Loading picture…</p>}
        {file?.error && (
          <div className="px-4 text-center">
            <p role="alert" className="text-sm font-semibold text-rose-700 dark:text-rose-300">{file.error}</p>
            {file.retry && (
              <button type="button" onClick={() => setAgain((n) => n + 1)} className="mt-3 cursor-pointer rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Try again</button>
            )}
          </div>
        )}
        {file?.url && (
          <img
            src={file.url}
            alt={`Sent by ${title}`}
            title={big ? "Click to fit" : "Click to make it bigger"}
            onClick={() => setBig((v) => !v)}
            onError={() => setFile({ error: "This picture type can't be shown here. Open it in Odoo." })}
            className={big ? "w-[200%] max-w-none cursor-zoom-out" : "max-h-full max-w-full cursor-zoom-in object-contain"}
          />
        )}
      </div>
    </dialog>
  );
}

function FileRow({ group, onMark, busy, setError, onPicture }) {
  const pictures = group.messages.flatMap((m) => m.files.filter((f) => f.kind === "image").map((f) => ({ id: f.id, at: m.at })));
  const open = (f) => (f.kind === "image"
    ? onPicture({ title: group.person?.name || pretty(group.phone || group.number), pictures, start: pictures.findIndex((x) => x.id === f.id) })
    : openFile(f.id, setError));
  const ids = group.messages.map((m) => m.id);
  const [note, setNote] = useState(group.note || "");
  const count = group.messages.reduce((n, m) => n + m.files.length, 0);
  const said = group.messages.map((m) => m.text).filter(Boolean).slice(0, 2);
  return (
    <Card
      tone={group.done ? "grey" : "red"}
      title={senderName(group.person, group.phone || group.number)}
      tag={group.done ? <Tag tone="green">Checked</Tag> : <Tag tone="red">{count} {count === 1 ? "file" : "files"} sent</Tag>}
      day={dayOf(group.lastAt)}
      time={timeOf(group.lastAt)}
      notes={[group.done && join(`Checked ${fmt(group.doneAt)}`, group.doneBy && `by ${group.doneBy}`)]}
    >
      <SenderCell person={group.person} phone={group.phone || group.number} />
      <Half>
        <Label>Files</Label>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {group.messages.flatMap((m) => m.files.map((f) => (
            <button key={f.id} type="button" title={f.name} onClick={() => open(f)} className={BTN}>
              {f.kind === "image" ? <ImageIcon className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />} {FILE_LABEL[f.kind] || "File"} · {fmt(m.at)}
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
            <button type="button" disabled={busy} onClick={() => onMark(ids, true, note)} className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
              <CheckCircle2 className="h-3.5 w-3.5" /> Checked
            </button>
          </div>
        )}
      </Half>
    </Card>
  );
}

/* ---------- red: 4+ messages, no reply ---------- */

function FloodRow({ flood, days }) {
  return (
    <Card
      tone="red"
      title={senderName(flood.person, flood.phone)}
      tag={<Tag tone="red">No reply</Tag>}
      day={`${flood.count} messages`}
      notes={[
        `First ${fmt(flood.firstAt)}`,
        `Last ${fmt(flood.lastAt)}`,
        flood.lastOutAt ? `We last wrote ${fmt(flood.lastOutAt)}` : `We have not written in ${days} days`,
      ]}
    >
      <SenderCell person={flood.person} phone={flood.phone} />
      <Half>
        <Label>Last messages</Label>
        {(flood.texts || []).filter(Boolean).length
          ? flood.texts.filter(Boolean).map((t, i) => <Quote key={i}>{t}</Quote>)
          : <p className="mt-1.5 text-sm text-slate-500">No text (pictures or voice notes).</p>}
      </Half>
    </Card>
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
    <Card
      tone={row.done ? "grey" : "red"}
      title={senderName(row.person, row.phone)}
      tag={row.done ? <Tag tone="green">Done</Tag> : <Tag tone="red">No screenshot in {waited(row.chosenAt)}</Tag>}
      day={dayOf(row.chosenAt)}
      time={timeOf(row.chosenAt)}
      notes={["Chose referrals at this time", row.done && join(`Done ${fmt(row.doneAt)}`, row.doneBy && `by ${row.doneBy}`)]}
    >
      <SenderCell person={row.person} phone={row.phone} />
      <Half>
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
            <button type="button" disabled={busy} onClick={() => onMark(row.key, true, note)} className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
              <CheckCircle2 className="h-3.5 w-3.5" /> Done
            </button>
          </div>
        )}
      </Half>
    </Card>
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
  const [viewer, setViewer] = useState(null);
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
      <div className="space-y-8">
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
      <div className="space-y-8">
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
        {shown.map((g) => <FileRow key={`${g.phone}|${g.done}|${g.messages[0]?.id}`} group={g} onMark={mark} busy={busy} setError={setError} onPicture={setViewer} />)}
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
      {viewer && <PictureViewer {...viewer} onClose={() => setViewer(null)} />}

      {data && (
        <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
          Updated {fmt(data.readAt)} · WhatsApp of the last {days} days · refreshes every minute
        </p>
      )}
    </div>
  );
}
