import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, BadgeCheck, ChevronDown, ClipboardCheck, Clock, FileSpreadsheet, IndianRupee, Inbox, Loader2, MessageCircle, Search, Send, Share2, Square, UserPlus, Users, XCircle } from "lucide-react";
import { API_BASE } from "../../config";

// Tutor verification on WhatsApp: import people from Excel, send the first
// message with one click; each button they tap sends the next message by itself.
// The work is done by backend/utils/verificationFlow.js; Panel 2 shows the same list.
const FILTERS = [
  { key: "all", label: "Everyone", icon: Users },
  { key: "new", label: "Not sent yet", icon: Clock },
  { key: "queued", label: "Sending now", icon: Send },
  { key: "waiting", label: "No answer yet", icon: Inbox },
  { key: "todo", label: "Check these", icon: ClipboardCheck },
  { key: "paid", label: "Chose ₹500", icon: IndianRupee },
  { key: "received", label: "Paid", icon: BadgeCheck },
  { key: "referral", label: "Chose referrals", icon: Share2 },
  { key: "no", label: "Said No", icon: XCircle },
  { key: "failed", label: "Failed", icon: AlertCircle },
];

const TONES = {
  green: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
  amber: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
  red: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300",
  grey: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};
// Odoo's delivery states, in plain words
const DELIVERY = {
  read: ["Read", "green"], replied: ["Read", "green"], delivered: ["Delivered", "green"],
  sent: ["Not on the phone yet", "amber"], outgoing: ["Sending", "grey"],
  error: ["Not delivered", "red"], bounced: ["Not delivered", "red"], cancel: ["Not delivered", "red"],
};

const CARD = "mb-6 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900";
const FIELD = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100";
const PRIMARY = "inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer";
const PLAIN = "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer";

const fmt = (d) =>
  d ? new Date(d).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";
const people = (n) => `${n} ${n === 1 ? "person" : "people"}`;

async function api(path, { json, file } = {}) {
  const post = json || file;
  const res = await fetch(`${API_BASE}/verification-flow${path}`, {
    method: post ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${localStorage.getItem("adminToken")}`,
      ...(post ? { "Content-Type": file ? "application/octet-stream" : "application/json" } : {}),
    },
    body: file || (json ? JSON.stringify(json) : undefined),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) throw new Error("Your login has expired. Please log out and log in again.");
  if (res.status === 413) throw new Error("This file is too big (5 MB at most).");
  if (!res.ok || data.ok === false) throw new Error(data.reason || data.message || `Request failed (${res.status})`);
  return data;
}

const Badge = ({ tone, title, children }) => (
  <span title={title} className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${TONES[tone]}`}>{children}</span>
);

function Notice({ tone, children }) {
  const tones = {
    red: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300",
    green: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
    amber: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
  };
  return <div role={tone === "red" ? "alert" : "status"} className={`mb-4 rounded-xl border px-4 py-3 text-sm ${tones[tone]}`}>{children}</div>;
}

/** What the chosen file holds, shown before anybody is added. */
function FileCheck({ check, busy, onAdd, onCancel }) {
  const facts = [
    ["New people", check.fresh],
    ["Already on the list", check.already ? `${check.already} (they stay as they are)` : ""],
    ["Repeated in the file", check.repeated || ""],
    ["Name column", check.columns.name || "Not found"],
    ["Number column", check.columns.phone],
    ["Without a name", check.noName ? `${check.noName} (the message says "Tutor")` : ""],
  ].filter(([, value]) => value !== "");
  return (
    <div className="mt-4">
      <dl className="grid max-w-md grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        {facts.map(([label, value]) => (
          <React.Fragment key={label}>
            <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
            <dd className="font-semibold text-slate-900 dark:text-slate-100">{value}</dd>
          </React.Fragment>
        ))}
      </dl>
      {check.sample.length > 0 && (
        <ul className="mt-3 max-w-md divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm dark:divide-slate-800 dark:border-slate-800">
          {check.sample.map((p) => (
            <li key={p.phone} className="flex justify-between gap-4 px-3 py-2 text-slate-700 dark:text-slate-200"><span>{p.name || "(no name)"}</span><span>{p.phone}</span></li>
          ))}
          {check.fresh > check.sample.length && <li className="px-3 py-2 text-slate-500">and {check.fresh - check.sample.length} more</li>}
        </ul>
      )}
      {check.problemCount > 0 && (
        <div className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
          <b>{check.problemCount} {check.problemCount === 1 ? "row" : "rows"} will be left out:</b>
          {check.problems.slice(0, 10).map((p) => <div key={p.row}>Row {p.row}: {p.name || "(no name)"} {p.value && `· ${p.value}`} · {p.reason}</div>)}
          {check.problemCount > 10 && <div>and {check.problemCount - 10} more</div>}
        </div>
      )}
      <div className="mt-4 flex gap-2">
        <button type="button" className={PRIMARY} disabled={!!busy || !check.fresh} onClick={onAdd}>{busy === "save" ? "Adding…" : `Add ${people(check.fresh)}`}</button>
        <button type="button" className={PLAIN} disabled={!!busy} onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

/** Each message, its buttons and what they send. */
function FlowMap({ templates, outcomes }) {
  const byKey = Object.fromEntries(templates.map((t) => [t.key, t]));
  return (
    <div className={CARD}>
      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Which button sends what</h3>
      <ol className="mt-3 grid gap-3 lg:grid-cols-2">
        {templates.map((t) => (
          <li key={t.key} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-50 text-xs font-bold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">{t.step}</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">{t.label}</span>
              <span className="text-xs text-slate-500">{t.name}</span>
              <span className="ml-auto">
                {!t.status ? <Badge tone="grey">Could not check</Badge>
                  : t.status === "approved" ? <Badge tone="green">Approved</Badge>
                  : <Badge tone="red">{t.status === "missing" ? "Not in Odoo" : `Not approved: ${t.status}`}</Badge>}
              </span>
            </div>
            <ul className="mt-2 space-y-1 text-sm text-slate-600 dark:text-slate-300">
              {t.buttons.map((b) => (
                <li key={b.text}><b className="text-slate-800 dark:text-slate-100">{b.text}</b> → {b.next
                  ? `message ${byKey[b.next].step} (${byKey[b.next].label})`
                  : outcomes[b.outcome]?.todo ? "no message; listed under Check these" : "no message"}</li>
              ))}
            </ul>
            {t.buttonProblem && <div className="mt-2 text-sm text-rose-700 dark:text-rose-300">{t.buttonProblem}</div>}
            {t.body && (
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer text-indigo-600 dark:text-indigo-300">See the message</summary>
                <div className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">{t.body}</div>
              </details>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

const PAYMENT_STATUS = {
  unmatched: "Nobody on the list has this number. It may also be a parent.",
  other_amount: "This tutor paid an amount other than the fee, so they are not marked paid.",
  paid_twice: "This tutor had already paid.",
};

/** Razorpay payments that did not mark anybody paid by themselves. */
function PaymentsToCheck({ payments, busy, onMatch }) {
  const [phones, setPhones] = useState({});
  if (!payments?.length) return null;
  return (
    <div className={CARD}>
      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Payments to check</h3>
      <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
        {payments.map((p) => (
          <li key={p.paymentId} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
            <div>
              <div className="font-semibold text-slate-900 dark:text-slate-100">{p.currency === "INR" ? "₹" : `${p.currency} `}{p.rupees} from {p.phone || p.email || "an unknown number"}</div>
              <div className="text-xs text-slate-500">{fmt(p.paidAt)} · {p.paymentId}</div>
              <div className="text-xs text-slate-500">{PAYMENT_STATUS[p.status]}</div>
            </div>
            {p.status === "unmatched" && (
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); onMatch(p, phones[p.paymentId] || ""); }}>
                <input className={`${FIELD} w-48`} value={phones[p.paymentId] || ""} onChange={(e) => setPhones({ ...phones, [p.paymentId]: e.target.value })}
                  placeholder="Tutor's WhatsApp number" aria-label={`Tutor's WhatsApp number for ${p.paymentId}`} inputMode="tel" required />
                <button type="submit" className={PLAIN} disabled={!!busy}>Mark paid</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function PersonRow({ person: p, data, disabled, onSend }) {
  const template = data.templates.find((t) => t.key === p.template);
  const outcome = data.outcomes[p.outcome];
  const [word, tone] = DELIVERY[p.delivery] || ["Delivery unknown", "grey"];
  const why = p.sendStatus === "Failed" ? p.failureReason : p.deliveryError;
  return (
    <tr className="align-top hover:bg-slate-50 dark:hover:bg-slate-800/40">
      <td className="px-4 py-3">
        <div className="font-semibold text-slate-900 dark:text-white">{p.name || "(no name)"}</div>
        <div className="text-xs text-slate-500">{p.phone}</div>
        {p.file && <div className="max-w-[12rem] truncate text-xs text-slate-400" title={p.file}>{p.file}</div>}
      </td>
      <td className="px-4 py-3">
        {!template ? <Badge tone={p.first === "queued" ? "amber" : "grey"}>{p.first === "queued" ? "Waiting to go" : "Not sent yet"}</Badge> : (
          <>
            <div className="mb-1 whitespace-nowrap text-slate-700 dark:text-slate-200">{template.step}. {template.label}</div>
            {p.sendStatus === "Failed" ? <Badge tone="red">Failed</Badge> : <Badge tone={tone}>{word}</Badge>}
            {why && <div className="mt-1 max-w-xs text-xs text-rose-600 dark:text-rose-300">{why}</div>}
          </>
        )}
      </td>
      <td className="px-4 py-3">
        {outcome && (
          <>
            <Badge tone={outcome.todo ? "amber" : p.outcome === "said_no" ? "red" : "green"} title={p.taps.map((t) => `${fmt(t.at)}: ${t.button}`).join("\n")}>{outcome.label}</Badge>
            {p.paidAt && <div className="mt-1 text-xs text-slate-500">Razorpay, {fmt(p.paidAt)}<br />{p.paymentId}</div>}
            {p.lastButton && <div className="mt-1 text-xs text-slate-500">Tapped {p.lastButton}, {fmt(p.lastButtonAt)}</div>}
          </>
        )}
        {p.lastText && <div className="mt-1 max-w-xs text-xs text-slate-500">Wrote: {p.lastText.slice(0, 120)}</div>}
        {!outcome && !p.lastText && <span className="text-xs text-slate-400">No answer</span>}
      </td>
      <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">{fmt(p.sentAt) || "—"}</td>
      <td className="px-4 py-3">
        <select value="" disabled={disabled} onChange={(e) => onSend(p, data.templates.find((t) => t.key === e.target.value))} aria-label={`Send a message to ${p.name || p.phone}`} className={`${FIELD} min-w-32 py-2`}>
          <option value="">Send…</option>
          {data.templates.map((t) => <option key={t.key} value={t.key}>{t.step}. {t.label}</option>)}
        </select>
      </td>
    </tr>
  );
}

export default function TutorVerification() {
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState(""); // `query`, a moment after typing stops
  const [page, setPage] = useState(0);
  const [file, setFile] = useState(null);
  const [check, setCheck] = useState(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const latest = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => { setSearch(query.trim()); setPage(0); }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const load = useCallback(async () => {
    const ask = ++latest.current; // an older answer arriving late is dropped
    try {
      const d = await api(`?filter=${filter}&q=${encodeURIComponent(search)}&page=${page}`);
      if (ask === latest.current) { setData(d); setLoadError(""); }
    } catch (err) {
      if (ask === latest.current) setLoadError(err.message);
    }
  }, [filter, search, page]);

  // Kept up to date while it is open
  useEffect(() => {
    load();
    const timer = setInterval(() => { if (!document.hidden) load(); }, 10000);
    return () => { clearInterval(timer); latest.current += 1; };
  }, [load]);

  /** Runs one action: its button shows as busy, and the list is read again after it. */
  const act = async (what, work) => {
    setBusy(what);
    setError("");
    setNotice("");
    try {
      const said = await work();
      if (said) setNotice(said);
    } catch (err) {
      setError(err.message);
    }
    if (what !== "check") await load();
    setBusy("");
  };

  const chooseFile = (chosen) => {
    if (!chosen) return;
    setFile(chosen);
    setCheck(null);
    act("check", async () => {
      try {
        setCheck(await api("/import", { file: chosen }));
      } catch (err) {
        setFile(null);
        throw err;
      }
    });
  };
  const addFile = () => act("save", async () => {
    const r = await api(`/import?save=1&name=${encodeURIComponent(file.name)}`, { file });
    setFile(null);
    setCheck(null);
    return `Added ${people(r.added)}. Nothing has been sent yet.`;
  });
  const addPerson = (e) => {
    e.preventDefault();
    act("person", async () => {
      const r = await api("/person", { json: { name, phone } });
      if (!r.added) return "This number is already on the list.";
      setName("");
      setPhone("");
      return `Added ${name.trim() || phone}. Nothing has been sent yet.`;
    });
  };

  const fresh = data?.counts.new || 0;
  const wanted = Math.floor(Number(amount));
  const toSend = wanted > 0 ? Math.min(wanted, fresh) : fresh;
  const firstTemplate = data?.templates.find((t) => t.key === "first");
  const firstReady = !firstTemplate?.status || firstTemplate.status === "approved";

  const start = () => {
    if (!window.confirm(`Send the first WhatsApp message to ${people(toSend)} now?`)) return;
    act("start", async () => {
      // The number shown, so people somebody else adds meanwhile are not included unseen
      const r = await api("/start", { json: { limit: toSend } });
      setAmount("");
      return `Sending to ${people(r.queued)}.`;
    });
  };
  const stop = () => act("stop", async () => `Stopped. ${people((await api("/stop", { json: {} })).stopped)} not sent.`);
  const removeUnsent = () => {
    if (!window.confirm("Remove everyone who has not been sent a message from the list?")) return;
    act("remove", async () => `Removed ${people((await api("/remove-unsent", { json: {} })).removed)}.`);
  };
  const sendOne = (person, template) => {
    if (!template) return;
    const who = `${person.name || "this person"} (${person.phone})`;
    if (!window.confirm(`Send "${template.step}. ${template.label}" to ${who} on WhatsApp now?`)) return;
    act("send", async () => {
      await api("/send", { json: { contactId: person.id, template: template.key } });
      return `Sending "${template.label}" to ${who}.`;
    });
  };

  const matchPayment = (payment, tutorPhone) => {
    if (!window.confirm(`Mark the tutor with number ${tutorPhone} as paid with ${payment.paymentId}? They may get the confirmation on WhatsApp.`)) return;
    act("match", async () => `${(await api("/match-payment", { json: { paymentId: payment.paymentId, phone: tutorPhone } })).name} is marked paid.`);
  };

  return (
    <div className="animate-slideFade">
      <div className="mb-6">
        <h2 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
          <MessageCircle className="h-6 w-6 text-indigo-600" /> Tutor Verification
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          A tutor who submits the full registration form gets the first WhatsApp message by itself. Add other people from Excel and send it to them with one click. Every button they tap sends the right next message by itself.
        </p>
      </div>

      {loadError && <Notice tone="red">{loadError}</Notice>}
      {error && <Notice tone="red">{error}</Notice>}
      {notice && <Notice tone="green">{notice}</Notice>}
      {data && !data.sendingEnabled && <Notice tone="amber">Real sending is off on this server, so nothing goes out from this page.</Notice>}

      {!data ? (
        !loadError && <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>
      ) : (
        <>
          <div className="grid items-start gap-x-6 lg:grid-cols-2">
            <div className={CARD}>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">1. Add people</h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                An Excel (.xlsx) or CSV file with one column for the name and one for the phone number. Nothing is sent yet, and a number already on the list is never added twice.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <label className={`${PRIMARY} focus-within:ring-2 focus-within:ring-indigo-500/40 ${busy ? "pointer-events-none opacity-50" : ""}`}>
                  <FileSpreadsheet className="h-4 w-4" /> {busy === "check" ? "Reading…" : "Choose Excel file"}
                  {/* Emptied after each choice, so the same file can be chosen again */}
                  <input type="file" accept=".xlsx,.csv" className="sr-only" disabled={!!busy} onChange={(e) => { chooseFile(e.target.files[0]); e.target.value = ""; }} />
                </label>
                {file && <span className="break-all text-sm text-slate-600 dark:text-slate-300">{file.name}</span>}
              </div>
              {check && <FileCheck check={check} busy={busy} onAdd={addFile} onCancel={() => { setFile(null); setCheck(null); }} />}
              <details className="group mt-4 text-sm">
                <summary className="flex cursor-pointer list-none items-center gap-1 font-medium text-slate-700 dark:text-slate-200">
                  <ChevronDown className="h-4 w-4 shrink-0 transition group-open:rotate-180" /> Add one person by hand (good for a test with your own number)
                </summary>
                <form onSubmit={addPerson} className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                  <input className={FIELD} value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" aria-label="Name" />
                  <input className={FIELD} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="WhatsApp number" aria-label="WhatsApp number" inputMode="tel" required />
                  <button type="submit" className={PLAIN} disabled={!!busy}><UserPlus className="h-4 w-4" /> Add</button>
                </form>
              </details>
            </div>

            <div className={CARD}>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">2. Send the first message</h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Only people who have never had it get it. After that, whatever button they tap sends the next message by itself, usually within a few seconds.
              </p>
              {data.stopReason && <div className="mt-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">{data.stopReason} The rest are back under Not sent yet.</div>}
              <div className="mt-4 flex flex-wrap items-end gap-3">
                <button type="button" className={PRIMARY} disabled={!!busy || !data.sendingEnabled || !toSend || !firstReady} onClick={start}>
                  <Send className="h-4 w-4" /> {busy === "start" ? "Starting…" : `Send to ${people(toSend)}`}
                </button>
                <label className="w-36 text-xs font-medium text-slate-500 dark:text-slate-400">
                  How many now
                  <input className={`${FIELD} mt-1`} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={`All (${fresh})`} inputMode="numeric" />
                </label>
              </div>
              {!firstReady && <div className="mt-3 text-sm text-rose-700 dark:text-rose-300">The first template is not approved in Odoo, so it cannot be sent.</div>}
              {data.queue.first > 0 && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                  <span><b>{data.queue.first}</b> still to go, about one every 2 seconds. You can close this page.</span>
                  <button type="button" className={`${PLAIN} py-1.5`} disabled={!!busy} onClick={stop}><Square className="h-3.5 w-3.5" /> Stop</button>
                </div>
              )}
              {fresh > 0 && <button type="button" onClick={removeUnsent} disabled={!!busy} className="mt-4 text-sm text-slate-500 underline hover:text-slate-700 disabled:opacity-50 dark:hover:text-slate-200 cursor-pointer">Remove everyone not sent yet</button>}
            </div>
          </div>

          <PaymentsToCheck payments={data.payments} busy={busy} onMatch={matchPayment} />

          <div className="mb-6 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap gap-2 px-4 pt-4">
              {FILTERS.map(({ key, label, icon: Icon }) => (
                <button key={key} type="button" aria-pressed={filter === key} onClick={() => { setFilter(key); setPage(0); }}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition cursor-pointer ${filter === key
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-slate-200 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:text-slate-300"}`}>
                  <Icon className="h-3.5 w-3.5" /> {label}
                  <span className={filter === key ? "" : ["failed", "todo"].includes(key) && data.counts[key] ? "font-bold text-rose-600 dark:text-rose-300" : "text-slate-400"}>{data.counts[key]}</span>
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2 border-y border-slate-200 px-4 py-3 dark:border-slate-800">
              <Search className="h-4 w-4 text-slate-400" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name or number" aria-label="Search name or number"
                className="min-w-0 flex-1 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none dark:text-slate-100" />
              <span className="text-xs text-slate-400">{people(data.total)}</span>
            </div>
            {!data.contacts.length ? (
              <div className="p-8 text-center text-sm text-slate-500">{data.counts.all ? "Nobody here." : "Nobody yet. Choose an Excel file above."}</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                    <tr>{["Person", "Last message", "Their answer", "Sent", "Send by hand"].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {data.contacts.map((p) => <PersonRow key={p.id} person={p} data={data} disabled={!!busy || !data.sendingEnabled} onSend={sendOne} />)}
                  </tbody>
                </table>
              </div>
            )}
            {data.pages > 1 && (
              <div className="flex items-center gap-3 border-t border-slate-200 px-4 py-3 text-sm text-slate-500 dark:border-slate-800">
                <button type="button" className={`${PLAIN} py-1.5`} disabled={!data.page} onClick={() => setPage(data.page - 1)}>Previous</button>
                Page {data.page + 1} of {data.pages}
                <button type="button" className={`${PLAIN} py-1.5`} disabled={data.page + 1 >= data.pages} onClick={() => setPage(data.page + 1)}>Next</button>
              </div>
            )}
          </div>

          <FlowMap templates={data.templates} outcomes={data.outcomes} />
        </>
      )}
    </div>
  );
}
