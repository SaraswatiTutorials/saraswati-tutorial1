import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, UserRound } from "lucide-react";
import "../../styles/tutor-badge.css";

// The tutor's ID badge on a lanyard, filling in while they fill the registration form.
// It swings a little each time a detail is added, and gets a seal once everything,
// including the two required documents, is in.
// "side": next to the form (large screens). "fold": a bar that opens it, for phones.

const digits = (v) => String(v || "").replace(/\D/g, "");

function experienceText(value) {
  const n = parseInt(value, 10);
  if (!value) return "";
  if (n === 0) return "New to teaching";
  if (Number.isFinite(n)) return `${n}${/\+/.test(value) ? "+" : ""} ${n === 1 ? "year" : "years"} teaching`;
  return String(value);
}

const shortGrade = (g) => String(g).replace(/\s*\(.*\)\s*$/, "");

export function readBadge(form, photo, docs) {
  const place = [form.area, form.city].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", ");
  const checks = [
    !!String(form.name || "").trim(),
    !!String(form.email || "").trim(),
    digits(form.phone).length >= 10,
    !!form.gender,
    !!form.experience,
    !!String(form.qualification || "").trim(),
    (form.grades || []).length > 0,
    (form.boards || []).length > 0,
    (form.subjects || []).length > 0,
    !!(place || form.latitude),
    (form.timings || []).length > 0,
    !!photo,
    !!docs.idProof,
    !!docs.expCert,
  ];
  return {
    name: String(form.name || "").trim(),
    line: [String(form.qualification || "").trim(), experienceText(form.experience)].filter(Boolean).join(" · "),
    subjects: form.subjects || [],
    grades: (form.grades || []).map(shortGrade),
    boards: form.boards || [],
    place: place + (place && form.maxTravelDistance ? ` · up to ${form.maxTravelDistance}` : ""),
    timings: form.timings || [],
    phone: digits(form.phone),
    photo,
    docs,
    done: checks.filter(Boolean).length,
    total: checks.length,
  };
}

// Decorative bars at the bottom of the badge, made from the phone number
function Bars({ seed }) {
  const source = (seed || "SARASWATITUTOR").split("");
  const bars = [];
  source.forEach((ch, i) => {
    const c = ch.charCodeAt(0);
    bars.push({ w: (c % 3) + 1, gap: i });
    bars.push({ w: ((c >> 2) % 2) + 1, gap: `${i}b` });
  });
  return (
    <span className="tb-bars" aria-hidden="true">
      {bars.map((b) => (
        <i key={b.gap} style={{ width: b.w }} />
      ))}
    </span>
  );
}

function Fact({ label, filled, empty, children }) {
  return (
    <div className="tb-fact">
      <dt>{label}</dt>
      <dd className={filled ? "" : "is-empty"}>
        {filled ? <span key="in" className="tb-in block">{children}</span> : empty}
      </dd>
    </div>
  );
}

const Chips = ({ items, max = 6 }) => (
  <span className="tb-chips">
    {items.slice(0, max).map((s) => (
      <span className="tb-chip" key={s}>{s}</span>
    ))}
    {items.length > max ? <span className="tb-chip">+{items.length - max}</span> : null}
  </span>
);

function Photo({ b }) {
  const initials = b.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return (
    <span className="tb-photo">
      {b.photo ? <img src={b.photo} alt="" /> : initials ? initials : <UserRound aria-hidden="true" />}
    </span>
  );
}

function Badge({ b }) {
  // Swing once each time another detail is filled
  const last = useRef(b.done);
  const [swing, setSwing] = useState(0);
  useEffect(() => {
    if (b.done > last.current) setSwing((n) => n + 1);
    last.current = b.done;
  }, [b.done]);

  const complete = b.done === b.total;
  return (
    <div className="tb">
      <div className={`tb-hang ${swing ? (swing % 2 ? "is-swing" : "is-swing is-swing-b") : ""}`}>
        <div className="tb-strap" aria-hidden="true">
          <span>SARASWATI TUTORIALS</span>
        </div>
        <div className="tb-clip" aria-hidden="true" />
        <div className="tb-card">
          <div className="tb-top">
            <span className="tb-slot" aria-hidden="true" />
            <div className="tb-brand">
              <b>Saraswati Tutorials</b>
              <span className="tb-role">TUTOR</span>
            </div>
          </div>
          <Photo b={b} />
          {complete ? <div className="tb-seal">Ready for review</div> : null}

          <div className="tb-body">
            <p className={`tb-name ${b.name ? "" : "is-empty"}`}>{b.name || "Your name"}</p>
            <p className="tb-sub">{b.line || "Qualification · experience"}</p>

            <dl className="tb-facts">
              <Fact label="Teaches" filled={b.subjects.length > 0} empty="Subjects you teach">
                <Chips items={b.subjects} />
              </Fact>
              <Fact label="Classes" filled={b.grades.length > 0} empty="Classes you teach">
                {b.grades.join(", ")}
              </Fact>
              <Fact label="Boards" filled={b.boards.length > 0} empty="Boards you know">
                {b.boards.join(", ")}
              </Fact>
              <Fact label="Area" filled={!!b.place} empty="Where you teach">
                {b.place}
              </Fact>
              <Fact label="Free at" filled={b.timings.length > 0} empty="Your free times">
                {b.timings.length > 2 ? `${b.timings.slice(0, 2).join(", ")} +${b.timings.length - 2} more` : b.timings.join(", ")}
              </Fact>
            </dl>
          </div>

          <div className="tb-foot">
            <Bars seed={b.phone} />
            <p className="tb-docs">
              <b>Documents</b>
              <span className={b.docs.idProof ? "ok" : ""}>{b.docs.idProof ? "✓ ID proof" : "ID proof needed"}</span>
              <br />
              <span className={b.docs.expCert ? "ok" : ""}>{b.docs.expCert ? "✓ Certificate" : "Certificate needed"}</span>
            </p>
          </div>
        </div>
      </div>

      <div className="tb-progress">
        {complete ? "Everything is filled. You can submit." : `${b.done} of ${b.total} details added`}
        <div>
          <span style={{ width: `${(b.done / b.total) * 100}%` }} />
        </div>
      </div>
    </div>
  );
}

export default function TutorBadge({ form, photo, docs, variant = "side" }) {
  const [open, setOpen] = useState(false);
  const b = readBadge(form, photo, docs);
  if (variant === "side") return <Badge b={b} />;

  return (
    <div className="tb mb-6">
      <button type="button" className="tb-tab" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <Photo b={b} />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-bold text-slate-900 dark:text-white">Your tutor badge</span>
          <span className="block text-sm text-slate-600 dark:text-slate-300">
            {b.done === b.total ? "Everything is filled" : `${b.done} of ${b.total} details added`}
          </span>
        </span>
        <span className="text-sm font-semibold text-blue-700 dark:text-blue-300">{open ? "Hide" : "See it"}</span>
        <ChevronDown className={`h-5 w-5 shrink-0 text-slate-500 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="mx-auto max-w-[340px] pt-2">
          <Badge b={b} />
        </div>
      )}
    </div>
  );
}
