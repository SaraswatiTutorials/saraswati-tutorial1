import React, { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { PLANS } from "../../data/plansConfig";
import "../../styles/request-note.css";

// The parent's tutor request, written on a notebook page while they fill the enquiry
// form: details appear in handwriting, the teacher ticks each one in the margin,
// subjects get a highlighter, the fee is circled and a stamp lands when it is complete.
// "side": the page next to the form (large screens). "strip": a strip of the page above
// the form on step 3, where the plan cards need the full width. "fold": a paper tab that
// opens the page, for phones.

const PLAN_NAMES = Object.fromEntries(PLANS.map((plan) => [plan.id, plan.title]));
const TUTOR_GENDER = { Flexible: "any tutor", Male: "male tutor", Female: "female tutor" };

function to12h(value) {
  const [h, m] = String(value || "").split(":").map(Number);
  if (!Number.isFinite(h)) return "";
  const hour = h % 12 || 12;
  return `${hour}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
}

const digits = (v) => String(v || "").replace(/\D/g, "");
const classLabel = (c) => (c ? (/^\d+$/.test(String(c)) ? `Class ${c}` : String(c)) : "");
const rupees = (n) => `₹${n.toLocaleString("en-IN")}`;

// What the request knows so far, and how many of its details are filled
export function readRequest(form) {
  const wards = (form.wards || []).map((w) => ({
    name: String(w.studentName || "").trim(),
    line: [classLabel(w.classGrade), w.curriculum].filter(Boolean).join(", "),
    subjects: (Array.isArray(w.subjectsNeeded) ? w.subjectsNeeded : []).filter(Boolean),
  }));
  const online = String(form.preferredMode || "").toLowerCase().includes("online");
  const place = [form.area, form.city].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", ");
  const time = form.startTime ? `${to12h(form.startTime)}${form.endTime ? ` – ${to12h(form.endTime)}` : ""}` : "";
  const fee = Number(form.finalPrice ?? form.monthlyFees);
  const first = wards[0] || { name: "", line: "", subjects: [] };

  const checks = [
    !!String(form.parentName || "").trim(),
    digits(form.phone).length >= 10,
    !!(form.address || form.area || form.latitude),
    !!first.name,
    !!(form.wards?.[0]?.classGrade),
    !!(form.wards?.[0]?.curriculum),
    first.subjects.length > 0,
    !!form.preferredMode,
    !!form.startTime,
    !!form.planType,
  ];

  return {
    wards,
    online,
    mode: form.preferredMode ? (online ? "online" : "home tuition") : "",
    place,
    time,
    tutor: TUTOR_GENDER[form.preferredGender] || "",
    parent: String(form.parentName || "").trim(),
    phone: String(form.phone || "").trim(),
    phoneDone: digits(form.phone).length >= 10,
    plan: form.planType ? PLAN_NAMES[form.planType] || form.planType : "",
    days: form.daysPerWeek ? `${form.daysPerWeek} days a week, ${form.hoursPerDay || "?"} hrs` : "",
    fee: Number.isFinite(fee) && fee > 0 ? fee : null,
    done: checks.filter(Boolean).length,
    total: checks.length,
  };
}

const Tick = () => (
  <svg className="rq-tick" viewBox="0 0 24 20" aria-hidden="true">
    <path d="M3 11 L9 17 L21 3" />
  </svg>
);

// One ruled line: printed label, handwritten value, a red tick once it is filled.
// The value is "written" once, when it first appears; after that it updates as typed.
function Line({ label, done, children, later }) {
  return (
    <div className="rq-row">
      {done ? <Tick key="t" /> : null}
      <span className="rq-label">{label}</span>
      <span className="rq-value">
        {done ? (
          <span key="w" className="rq-write">{children}</span>
        ) : later ? (
          <span className="rq-later">{later}</span>
        ) : null}
      </span>
    </div>
  );
}

function useToday() {
  // Set after the page loads, so the prerendered page and the browser agree
  const [today, setToday] = useState("");
  useEffect(() => {
    setToday(new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" }));
  }, []);
  return today;
}

function Page({ r, step, folded = false }) {
  const today = useToday();
  const students = r.wards.some((w) => w.name) ? r.wards.filter((w) => w.name || w.line) : [r.wards[0] || { name: "", line: "", subjects: [] }];
  const left = r.total - r.done;
  const later = step < 3 ? "in step 3" : "";

  return (
    <div className="rq">
      <div className="rq-page">
        {folded ? null : <span className="rq-tape" aria-hidden="true" />}
        <div className="rq-head">
          <div>
            <h2 className="rq-title">Tutor request</h2>
            <svg className="rq-underline" viewBox="0 0 150 10" aria-hidden="true">
              <path d="M2 6 C 30 1, 60 9, 90 5 S 135 2, 148 5" fill="none" stroke="#c2352b" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <span className="rq-date">{today}</span>
        </div>

        <div className="rq-lines">
          {students.map((w, i) => (
            <div className="rq-student" key={i}>
              <Line label={students.length > 1 ? `Student ${i + 1}` : "Student"} done={!!w.name}>{w.name}</Line>
              <Line label="Class" done={!!w.line}>{w.line}</Line>
              <Line label="Subjects" done={w.subjects.length > 0}>
                {w.subjects.map((s) => (
                  <span className="rq-mark" key={s}>{s}</span>
                ))}
              </Line>
            </div>
          ))}
          <Line label={r.online ? "Classes" : "Area"} done={r.online || !!r.place}>
            {r.online ? "Online" : r.place}
          </Line>
          <Line label="Time" done={!!r.time} later={later}>
            {r.time}
            {r.tutor ? <small> · {r.tutor}</small> : null}
          </Line>
          <Line label="Parent" done={!!r.parent}>{r.parent}</Line>
          <Line label="Phone" done={r.phoneDone}>{r.phone}</Line>
          <Line label="Plan" done={!!r.plan} later={later}>
            {r.plan}
            {r.days ? <small> · {r.days}</small> : null}
          </Line>
          {r.fee ? (
            <div className="rq-row">
              <span className="rq-label">Fee</span>
              <span className="rq-value">
                <span className="rq-fee" key={r.fee}>
                  {rupees(r.fee)} <small>/ month</small>
                  <svg className="rq-circle" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
                    <path vectorEffect="non-scaling-stroke" d="M58 4 C 86 3, 99 13, 97 23 C 95 34, 70 39, 45 38 C 18 37, 2 30, 3 19 C 4 9, 24 3, 64 6" />
                  </svg>
                </span>
              </span>
            </div>
          ) : null}
        </div>

        {left > 0 ? (
          <p className="rq-left">
            {left === 1 ? "1 more thing to fill" : `${left} more things to fill`}
          </p>
        ) : (
          <div className="rq-stamp" role="img" aria-label="Ready to send">
            Ready<b>to send</b>
          </div>
        )}

        <p className="rq-note">
          One request for each child is enough. To change something later, just message us, there is no need to fill the form again.
        </p>
      </div>
    </div>
  );
}

function Strip({ r }) {
  return (
    <div className="rq">
      <div className="rq-strip">
        <span className="rq-tape" aria-hidden="true" />
        <div className="rq-strip-grid">
          <div>
            <span className="rq-label">Tutor request for</span>
            <span className="rq-value">{r.wards.map((w) => w.name).filter(Boolean).join(", ") || "your child"}</span>
            <span className="rq-value"><small>{r.wards.map((w) => w.line).filter(Boolean).join(" · ")}</small></span>
          </div>
          <div>
            <span className="rq-label">{r.online ? "Classes" : "Area"}</span>
            <span className="rq-value">{r.online ? "Online" : r.place || "—"}</span>
            <span className="rq-value"><small>{r.time || "pick a time below"}</small></span>
          </div>
          <div>
            <span className="rq-label">Plan</span>
            <span className="rq-value">{r.plan || <small>choose a plan below</small>}</span>
            {r.fee ? (
              <span className="rq-value">
                <span className="rq-fee" key={r.fee} style={{ fontSize: 22, padding: "0 10px" }}>
                  {rupees(r.fee)} <small>/ month</small>
                  <svg className="rq-circle" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
                    <path vectorEffect="non-scaling-stroke" d="M58 4 C 86 3, 99 13, 97 23 C 95 34, 70 39, 45 38 C 18 37, 2 30, 3 19 C 4 9, 24 3, 64 6" />
                  </svg>
                </span>
              </span>
            ) : null}
          </div>
          <div className="rq-strip-end">
            {r.done === r.total ? (
              <div className="rq-stamp rq-stamp-sm" role="img" aria-label="Ready to send">
                Ready<b>to send</b>
              </div>
            ) : (
              <span className="rq-done">{r.total - r.done === 1 ? "1 more thing to fill" : `${r.total - r.done} more things to fill`}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RequestTicket({ form, step, variant = "side" }) {
  const [open, setOpen] = useState(false);
  const r = readRequest(form);

  if (variant === "strip") return <Strip r={r} />;
  if (variant === "side") return <Page r={r} step={step} />;

  return (
    <div className="rq mb-6">
      <button type="button" className="rq-tab" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span>
          <span className="rq-title block">Tutor request</span>
          <span className="rq-tab-count">{r.done === r.total ? "all filled, ready to send" : `${r.done} of ${r.total} filled`}</span>
        </span>
        <span className="rq-tab-open">{open ? "Hide" : "See it"}</span>
        <ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="pt-4">
          <Page r={r} step={step} folded />
        </div>
      )}
    </div>
  );
}
