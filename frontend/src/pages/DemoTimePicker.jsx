import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { AlertCircle, CalendarCheck2, CalendarDays, Check, Clock, Hourglass, Loader2, Lock, Moon, Sun, Sunrise } from "lucide-react";
import { API_BASE } from "../config";
import BrandLogo from "../components/BrandLogo";
import "@fontsource-variable/plus-jakarta-sans";

// The parent picks the day and time of their child's demo class. Opened from
// the WhatsApp link Panel 2 sends (/demo-time/<token>). After the pick, the
// tutor is asked on WhatsApp to confirm it, and the parent is told once they do.
// Same look as the tutor feedback page: it sets every colour itself in both
// themes (data-own-colors keeps the site-wide dark fallbacks off it).

const ink = "text-[#141a33] dark:text-[#eef0fb]";
const muted = "text-[#5d6583] dark:text-[#9aa3c3]";
const card = "rounded-[22px] border border-[#e6e8f2] bg-white shadow-[0_1px_2px_rgba(20,26,51,0.04),0_8px_24px_-12px_rgba(20,26,51,0.08)] dark:border-[#232a47] dark:bg-[#121730] dark:shadow-none";
const picked = "border-[#5b50e6] bg-[#f4f3ff] text-[#3d33b8] ring-4 ring-[#5b50e6]/10 dark:border-[#8f88ff] dark:bg-[#8f88ff]/12 dark:text-[#dedbff] dark:ring-[#8f88ff]/10";
const idle = "border-[#e3e6f0] bg-white text-[#2a3150] hover:border-[#c9cde0] hover:bg-[#fafbfe] dark:border-[#2a3252] dark:bg-[#161c38] dark:text-[#dfe3f5] dark:hover:border-[#3a4470] dark:hover:bg-[#1a2142]";
const off = "cursor-not-allowed border-dashed border-[#e3e6f0] bg-transparent text-[#b4b9cc] line-through dark:border-[#2a3252] dark:text-[#4a5272]";

// Times are grouped so twelve buttons read at a glance
const PARTS = [
  { key: "morning", label: "Morning", icon: Sunrise, from: 7, to: 12 },
  { key: "afternoon", label: "Afternoon", icon: Sun, from: 12, to: 16 },
  { key: "evening", label: "Evening", icon: Moon, from: 16, to: 21 },
];
const hourOf = (id) => Number(String(id).slice(0, 2));
const startOf = (title) => String(title).split(" – ")[0];

function Page({ children, footer }) {
  return (
    <div data-own-colors className="plan-font relative min-h-screen overflow-hidden bg-[#f5f6fb] dark:bg-[#0a0e1f]">
      <Helmet>
        <title>Pick your demo time · Saraswati Tutorials</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(60%_60%_at_50%_0%,rgba(108,99,255,0.16),transparent_70%)] dark:bg-[radial-gradient(60%_60%_at_50%_0%,rgba(108,99,255,0.22),transparent_70%)]" />
      <div className="relative mx-auto w-full max-w-[600px] px-4 pb-36 pt-5 sm:px-5 sm:pt-8">{children}</div>
      {footer}
    </div>
  );
}

function Masthead() {
  return (
    <header className="mb-5 flex items-center gap-2.5">
      <BrandLogo className="h-9 w-9 rounded-xl object-cover" />
      <div className="leading-tight">
        <div className={`text-[14.5px] font-bold ${ink}`}>Saraswati Tutorials</div>
        <div className={`text-[11.5px] ${muted}`}>Demo class time</div>
      </div>
    </header>
  );
}

function Notice({ tone = "indigo", icon: Icon, title, children }) {
  const look = tone === "emerald"
    ? "bg-[#e3f7ee] text-[#12a06a] dark:bg-[#34d399]/15 dark:text-[#6ee7b7]"
    : tone === "rose" ? "bg-[#ffe4e8] text-[#e0445f] dark:bg-[#fb7185]/15 dark:text-[#fda4af]"
      : "bg-[#ecebff] text-[#5b50e6] dark:bg-[#8f88ff]/15 dark:text-[#b3aeff]";
  return (
    <div className={`${card} px-6 py-10 text-center sm:px-10`}>
      <span className={`mx-auto grid h-14 w-14 place-items-center rounded-2xl ${look}`}><Icon className="h-7 w-7" /></span>
      <h1 className={`mt-5 text-[22px] font-bold tracking-[-0.02em] ${ink}`}>{title}</h1>
      <div className={`mx-auto mt-2.5 max-w-[420px] text-[15px] leading-relaxed ${muted}`}>{children}</div>
    </div>
  );
}

function Section({ n, title, hint, done, children }) {
  return (
    <section className={`${card} p-5 sm:p-6`}>
      <div className="flex items-start gap-3.5">
        <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-[13px] font-bold ${
          done ? "bg-[#12a06a] text-white dark:bg-[#34d399] dark:text-[#06281b]" : "bg-[#f0f0fb] text-[#5b50e6] dark:bg-[#8f88ff]/15 dark:text-[#b3aeff]"}`}>
          {done ? <Check className="h-4 w-4" strokeWidth={3} /> : n}
        </span>
        <div>
          <h2 className={`text-[16.5px] font-bold leading-snug tracking-[-0.01em] ${ink}`}>{title}</h2>
          {hint && <p className={`mt-1 text-[13.5px] ${muted}`}>{hint}</p>}
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default function DemoTimePicker() {
  const { token } = useParams();
  const [info, setInfo] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}/demo-time/${encodeURIComponent(token || "")}`)
      .then(async (r) => {
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.message || "This demo link is not valid.");
        return body;
      })
      .then((body) => {
        if (cancelled) return;
        setInfo(body);
        // Start on the day picked before, if it is still offered, else the first day
        const before = body.pick && body.days.find((d) => d.date === body.pick.date);
        setDate(before ? before.date : body.days[0]?.date || "");
      })
      .catch((e) => { if (!cancelled) setLoadError(e.message || "Could not open this link."); });
    return () => { cancelled = true; };
  }, [token]);

  const day = useMemo(() => info?.days.find((d) => d.date === date) || null, [info, date]);
  const slotTitle = (id) => info?.slots.find((s) => s.id === id)?.title || "";
  const ready = !!(day && slot && day.slots.includes(slot));

  const chooseDay = (d) => {
    setError("");
    setDate(d.date);
    if (slot && !d.slots.includes(slot)) setSlot("");
  };

  async function submit(e) {
    e?.preventDefault();
    if (!ready) { setError(!slot ? "Please pick a time." : "Please pick a day."); return; }
    setSending(true);
    setError("");
    try {
      const r = await fetch(`${API_BASE}/demo-time/${encodeURIComponent(token)}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date, slot }),
      });
      const body = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(body.message || "Could not save your time. Please try again.");
      setDone(body);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  if (loadError) {
    return <Page><Masthead /><Notice tone="rose" icon={AlertCircle} title="Link not valid">{loadError} If you need help, reply to us on WhatsApp.</Notice></Page>;
  }
  if (!info) {
    return <Page><Masthead /><div className={`flex items-center justify-center gap-2 py-24 text-[15px] ${muted}`}><Loader2 className="h-5 w-5 animate-spin" /> Loading…</div></Page>;
  }

  const who = info.studentName ? `${info.studentName}'s` : "your child's";

  if (done) {
    return (
      <Page>
        <Masthead />
        <Notice tone="emerald" icon={CalendarCheck2} title={info.preview ? "Preview: time picked" : "Thank you!"}>
          You picked <b className={ink}>{done.pick.dateLabel}</b>, <b className={ink}>{done.pick.slotLabel}</b>.
          <br />{info.preview ? "Nothing was saved." : `We are confirming this time with ${info.tutorName} and will let you know on WhatsApp.`}
        </Notice>
      </Page>
    );
  }

  if (info.status === "confirmed" && info.pick) {
    return (
      <Page>
        <Masthead />
        <Notice tone="emerald" icon={CalendarCheck2} title="Your demo is confirmed">
          {info.tutorName} will take {who} demo class on <b className={ink}>{info.pick.dateLabel}</b>, <b className={ink}>{info.pick.slotLabel}</b>.
          <br />To change it, please reply to us on WhatsApp.
        </Notice>
      </Page>
    );
  }

  return (
    <Page
      footer={
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#e6e8f2] bg-white/85 backdrop-blur-xl dark:border-[#232a47] dark:bg-[#0d1226]/85">
          <div className="mx-auto flex w-full max-w-[600px] items-center gap-4 px-4 py-3 sm:px-5" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
            <div className="min-w-0 flex-1">
              <p className={`text-[12px] font-semibold uppercase tracking-wide ${muted}`}>Demo time</p>
              <p className={`truncate text-[14.5px] font-bold ${ready ? ink : muted}`}>
                {ready ? `${day.weekday} ${day.day} ${day.month} · ${startOf(slotTitle(slot))}` : day ? "Pick a time" : "Pick a day"}
              </p>
            </div>
            <button form="demo-time" type="submit" disabled={sending}
              className={`inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl px-6 text-[15px] font-bold transition-all duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#5b50e6]/30 disabled:opacity-70 ${
                ready
                  ? "bg-gradient-to-b from-[#6c63ff] to-[#5b50e6] text-white shadow-[0_8px_20px_-8px_rgba(91,80,230,0.7)] hover:brightness-110 active:scale-[0.98]"
                  : "bg-[#eceef5] text-[#8a91ab] dark:bg-[#1f2747] dark:text-[#6f789c]"}`}>
              {sending ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving</> : "Confirm time"}
            </button>
          </div>
        </div>
      }
    >
      <Masthead />
      {info.preview && (
        <div className="mb-4 rounded-2xl border border-dashed border-[#e2c46f] bg-[#fff9e8] px-4 py-3 text-[13px] leading-snug text-[#7a5a00] dark:border-[#6b5a2a] dark:bg-[#2a2310] dark:text-[#f0d88f]">
          <b>Preview.</b> This is the page parents get to pick the demo time, with sample details. Nothing you pick here is saved.
        </div>
      )}

      <form id="demo-time" onSubmit={submit} noValidate className="space-y-4">
        <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#5b50e6] via-[#6a5af0] to-[#8b5cf6] p-6 text-white shadow-[0_18px_40px_-18px_rgba(91,80,230,0.65)] sm:p-7">
          <div aria-hidden className="absolute -right-16 -top-16 h-52 w-52 rounded-full bg-white/10" />
          <div className="relative">
            <p className="text-[14px] font-medium text-white/80">{info.parentName ? `Dear ${info.parentName},` : "Dear parent,"}</p>
            <h1 className="mt-1.5 text-[26px] font-extrabold leading-[1.15] tracking-[-0.025em] sm:text-[29px]">
              When should {who} demo class be?
            </h1>
            <p className="mt-2 text-[14.5px] leading-relaxed text-white/80">
              Pick a day and a one-hour time that suits you. We'll confirm it with the tutor on WhatsApp.
            </p>
            <div className="mt-5 flex flex-wrap gap-1.5">
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-[12.5px] font-medium">👩‍🏫 {info.tutorName}</span>
              {info.studentName && <span className="rounded-full bg-white/15 px-2.5 py-1 text-[12.5px] font-medium">🎒 {info.studentName}{info.studentClass ? ` · ${info.studentClass}` : ""}</span>}
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-[12.5px] font-medium">⏱ 1 hour</span>
            </div>
          </div>
        </div>

        {info.status === "tutor_busy" && info.pick && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-[#f3d79b] bg-[#fff7e6] px-4 py-3.5 text-[14px] text-[#8a5300] dark:border-[#5a4720] dark:bg-[#2a2310] dark:text-[#fde68a]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{info.tutorName} can't make {info.pick.dateLabel}, {info.pick.slotLabel}. Please pick another time.</span>
          </div>
        )}
        {info.status === "picked" && info.pick && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-[#d9d6ff] bg-[#f4f3ff] px-4 py-3.5 text-[14px] text-[#3d33b8] dark:border-[#3a3570] dark:bg-[#8f88ff]/10 dark:text-[#dedbff]">
            <Hourglass className="mt-0.5 h-4 w-4 shrink-0" />
            <span>You picked {info.pick.dateLabel}, {info.pick.slotLabel}. We're confirming it with {info.tutorName}. You can still change it below.</span>
          </div>
        )}

        <Section n={1} title="Pick a day" hint={`The next ${info.days.length} days`} done={!!day}>
          <div className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1" role="radiogroup" aria-label="Day">
            {info.days.map((d) => {
              const on = d.date === date;
              return (
                <button key={d.date} type="button" role="radio" aria-checked={on} onClick={() => chooseDay(d)}
                  className={`flex w-[68px] shrink-0 snap-start flex-col items-center rounded-2xl border px-2 py-2.5 transition-all duration-150 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#5b50e6]/25 ${on ? picked : idle}`}>
                  <span className={`text-[11.5px] font-semibold uppercase tracking-wide ${on ? "" : muted}`}>{d.today ? "Today" : d.weekday}</span>
                  <span className="mt-0.5 text-[22px] font-extrabold leading-none tabular-nums">{d.day}</span>
                  <span className={`mt-1 text-[11.5px] ${on ? "" : muted}`}>{d.month}</span>
                </button>
              );
            })}
          </div>
        </Section>

        <Section n={2} title="Pick a time" hint={day?.today ? `Today, times at least ${info.noticeHours} hours from now` : "Each demo is one hour"} done={ready}>
          {!day ? (
            <p className={`flex items-center gap-2 text-[14px] ${muted}`}><CalendarDays className="h-4 w-4" /> Pick a day first.</p>
          ) : (
            <div className="space-y-4">
              {PARTS.map((part) => {
                const slots = info.slots.filter((s) => hourOf(s.id) >= part.from && hourOf(s.id) < part.to);
                const Icon = part.icon;
                return (
                  <div key={part.key}>
                    <div className={`mb-2 flex items-center gap-1.5 text-[12.5px] font-semibold uppercase tracking-wide ${muted}`}>
                      <Icon className="h-3.5 w-3.5" /> {part.label}
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label={part.label}>
                      {slots.map((s) => {
                        const open = day.slots.includes(s.id);
                        const on = slot === s.id && open;
                        return (
                          <button key={s.id} type="button" role="radio" aria-checked={on} disabled={!open}
                            onClick={() => { setError(""); setSlot(s.id); }}
                            className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-3 text-[14px] font-semibold transition-all duration-150 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#5b50e6]/25 ${!open ? off : on ? picked : idle}`}>
                            {on ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <Clock className="h-3.5 w-3.5 opacity-60" />}
                            {s.title.replace(":00", "").replace(":00", "")}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Section>

        {error && (
          <div role="alert" className="flex items-start gap-2.5 rounded-2xl border border-[#f6c4cd] bg-[#fff1f3] px-4 py-3.5 text-[14px] font-medium text-[#a3203a] dark:border-[#5a2532] dark:bg-[#2a121a] dark:text-[#fda4af]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
          </div>
        )}

        <p className={`flex items-center justify-center gap-1.5 pt-2 text-center text-[12.5px] ${muted}`}>
          <Lock className="h-3.5 w-3.5" /> Only the Saraswati Tutorials team and your tutor see this.
        </p>
      </form>
    </Page>
  );
}
