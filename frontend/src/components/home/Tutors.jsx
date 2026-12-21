// Our tutors, each shown as the ID card they would carry to your door. A card shows only
// what the tutor has told us: nothing is filled in for them. The tutors who fit what the
// visitor picked at the front door (subject and area) come first.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, ChevronLeft, ChevronRight, RotateCw, Search, UserPlus } from "lucide-react";
import { ANY_AREA } from "../../seo/home";
import { trackEvent } from "../../utils/analytics";

export function getInitials(name = "ST") {
  return name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

export function getTutorImage(photo) {
  if (!photo) return "";
  return photo.includes("/upload/") ? photo.replace("/upload/", "/upload/f_auto,q_auto,w_240/") : photo;
}

// Joined in the last 30 days: the card says "New".
const NEW_DAYS = 30;
const isNew = (t) => Boolean(t.createdAt) && Date.now() - new Date(t.createdAt).getTime() < NEW_DAYS * 864e5;
const low = (s) => String(s || "").toLowerCase().trim();
const areasOf = (t) => [t.location, ...(t.locations || []), t.area].filter(Boolean);
export const subjectsOf = (t) => [...new Map([t.subject, ...(t.subjects || []), ...(t.expertise || [])].map((s) => String(s || "").replace(/\s+/g, " ").trim()).filter(Boolean).map((s) => [s.toLowerCase(), s])).values()];
export const tutorArea = (t) => areasOf(t)[0] || "";
export const tutorSubject = (t) => subjectsOf(t).join(", ") || t.category || "";

// "Maths" and "Mathematics", "Accounts" and "Accountancy" are the same subject
const sameSubject = (a, b) => { const x = low(a), y = low(b); return Boolean(x && y) && (x.includes(y) || y.includes(x) || (x.length > 3 && x.slice(0, 4) === y.slice(0, 4))); };
const sameArea = (a, b) => { const x = low(a), y = low(b); return Boolean(x && y) && (x.includes(y) || y.includes(x)); };

function teaches(mode) {
  const m = low(mode); if (!m) return "";
  const online = m.includes("online"), home = /offline|home|person/.test(m);
  return online && home ? "At home and online" : online ? "Online" : home ? "At home" : mode;
}

// "3 year" reads "3 years"; "0 year" is left off the card
function years(value) {
  const text = String(value || "").trim(); const m = text.match(/^(\d+)(\+?)\s*(yrs?|years?)?\.?$/i);
  if (!m) return text; const n = Number(m[1]);
  return !n && !m[2] ? "" : `${n}${m[2]} ${n === 1 && !m[2] ? "year" : "years"}`;
}

// One colour per tutor for the initials, so the cards don't all look the same
const toneOf = (name = "") => [...name].reduce((n, c) => n + c.charCodeAt(0), 0) % 5;

// How the tutor fits the front door choice: 2 for the subject, 1 for the area
function fitOf(t, want) {
  if (!want?.picked) return { score: 0 };
  const subject = want.subject && want.subject !== "all subjects" ? want.subject : "";
  const area = want.area && want.area !== ANY_AREA ? want.area : "";
  const bySubject = Boolean(subject) && subjectsOf(t).some((s) => sameSubject(s, subject));
  const byArea = Boolean(area) && areasOf(t).some((a) => sameArea(a, area));
  const tag = bySubject && byArea ? `${subject} near ${area}` : bySubject ? `Teaches ${subject}` : byArea ? `Near ${area}` : "";
  return { score: (bySubject ? 2 : 0) + (byArea ? 1 : 0), tag };
}

function IdCard({ tutor, fit, focus, order, onViewProfile, onBook }) {
  const name = tutor.name || "Tutor";
  const all = subjectsOf(tutor);
  const subjects = focus ? [...all.filter((s) => sameSubject(s, focus)), ...all.filter((s) => !sameSubject(s, focus))] : all;
  const extra = subjects.length - 3;
  const rows = [
    ["Area", tutorArea(tutor)],
    ["Experience", years(tutor.experience)],
    ["Teaches", teaches(tutor.mode)],
    ["Studied", tutor.qualification],
  ].filter(([, value]) => value);
  return (
    <li className={`hm-id is-tone-${toneOf(name)}`} style={{ "--i": order % 4 }}>
      <article aria-label={`${name}, ${tutorSubject(tutor) || "tutor"}`}>
        <div className="hm-id-band" aria-hidden="true"><span>Saraswati Tutorials</span><b>Tutor</b></div>
        <div className="hm-id-face">
          <div className="hm-id-photo">
            {tutor.photo ? <img src={getTutorImage(tutor.photo)} alt={name} loading="lazy" width="120" height="132" /> : <span aria-hidden="true">{getInitials(name)}</span>}
          </div>
          {tutor.verified ? <span className="hm-id-stamp" title="Verified tutor">Verified</span> : null}
          {isNew(tutor) ? <span className="hm-id-new">New</span> : null}
        </div>
        <div className="hm-id-body">
          {fit.tag ? <p className="hm-id-fit"><Check aria-hidden="true" />{fit.tag}</p> : null}
          <h3>{name}</h3>
          {subjects.length ? (
            <p className="hm-id-subject">
              {subjects.slice(0, 3).map((s) => <span key={s} className={focus && sameSubject(s, focus) ? "is-focus" : undefined}>{s}</span>)}
              {extra > 0 ? <small>+{extra} more</small> : null}
            </p>
          ) : tutor.category ? <p className="hm-id-subject"><span>{tutor.category}</span></p> : null}
          {rows.length ? <dl>{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl> : null}
          {tutor.tagline || tutor.about ? <p className="hm-id-line">{tutor.tagline || tutor.about}</p> : null}
          <i className="hm-id-code" aria-hidden="true" />
          <div className="hm-id-actions">
            <button type="button" className="hm-button is-blue" onClick={() => onBook(tutor)}>Ask for a demo</button>
            <div>
              <button type="button" onClick={() => onViewProfile(tutor)}>View profile</button>
              <Link to="/payment">Pay for demo</Link>
            </div>
          </div>
        </div>
      </article>
    </li>
  );
}

export default function Tutors({ tutors, loading, failed, onRetry, want, onViewProfile, onBook }) {
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [shown, setShown] = useState(3);
  const rowRef = useRef(null);
  const jumpTo = useRef(null);

  useEffect(() => setShown(3), [query, subject, verifiedOnly, onlineOnly]);

  // The subjects most tutors teach, as quick buttons
  const topSubjects = useMemo(() => {
    const count = new Map();
    tutors.forEach((t) => new Set(subjectsOf(t).map((s) => s.replace(/\s+/g, " "))).forEach((s) => {
      const key = low(s); const seen = count.get(key) || { name: s, n: 0 }; seen.n += 1; count.set(key, seen);
    }));
    return [...count.values()].sort((a, b) => b.n - a.n).slice(0, 6).map((s) => s.name);
  }, [tutors]);

  const list = useMemo(() => {
    const q = low(query);
    return tutors
      .filter((t) => !q || [t.name, t.category, ...areasOf(t)].some((x) => low(x).includes(q)) || subjectsOf(t).some((s) => low(s).includes(q) || (q.length > 3 && sameSubject(s, q))))
      .filter((t) => !subject || subjectsOf(t).some((s) => low(s) === low(subject)))
      .filter((t) => !verifiedOnly || t.verified)
      .filter((t) => !onlineOnly || low(t.mode).includes("online"))
      .map((t) => ({ t, fit: fitOf(t, want) }))
      .sort((a, b) => b.fit.score - a.fit.score || new Date(b.t.createdAt || 0) - new Date(a.t.createdAt || 0));
  }, [tutors, query, subject, verifiedOnly, onlineOnly, want]);

  const matches = list.filter((x) => x.fit.score > 0).length;
  // The subject being looked for comes first on each card
  const doorSubject = want?.picked && want.subject !== "all subjects" ? want.subject : "";
  const focus = subject || (query.trim().length > 3 && tutors.some((t) => subjectsOf(t).some((s) => sameSubject(s, query.trim()))) ? query.trim() : "") || doorSubject;
  const search = (text) => { setQuery(text); setSubject(""); };
  const pickSubject = (name) => { setSubject(name); setQuery(""); };
  const choice = want?.picked && want.subject !== "all subjects" ? `${want.subject}${want.area && want.area !== ANY_AREA ? ` near ${want.area}` : ""}` : "";
  const filtered = Boolean(query || subject || verifiedOnly || onlineOnly);
  const clear = () => { setQuery(""); setSubject(""); setVerifiedOnly(false); setOnlineOnly(false); };

  // On phones the cards are a sideways row: "See more" moves it to the first new card
  const more = () => { jumpTo.current = shown; setShown((n) => n + 4); };
  useEffect(() => {
    const row = rowRef.current, n = jumpTo.current; jumpTo.current = null;
    if (n === null || !row || getComputedStyle(row).overflowX !== "auto") return;
    const card = row.children[n]; if (card) row.scrollBy({ left: card.getBoundingClientRect().left - row.getBoundingClientRect().left - 20, behavior: "smooth" });
  }, [shown]);
  const slide = (way) => { const row = rowRef.current; if (row) row.scrollBy({ left: way * Math.min(320, row.clientWidth * 0.85), behavior: "smooth" }); };

  return (
    <section id="tutors" className="hm-staff" data-own-colors aria-labelledby="hm-staff-title">
      <div className="hm-wrap">
        <header className="hm-staff-head">
          <div>
            <h2 id="hm-staff-title">Meet the tutors who come to your door</h2>
            <p>Look through our newest tutors. Search by subject, name or area, and ask for a free demo with the one you like.</p>
          </div>
          <Link to="/become-a-tutor" className="hm-staff-join" onClick={() => trackEvent("become_tutor")}><UserPlus aria-hidden="true" />Are you a tutor? Join us</Link>
        </header>

        <div className="hm-staff-tools">
          <label className="hm-staff-search">
            <Search aria-hidden="true" />
            <span className="sr-only">Search tutors</span>
            <input type="search" value={query} onChange={(e) => search(e.target.value)} placeholder="Search subject, name or area" />
          </label>
          <div className="hm-staff-chips" role="group" aria-label="Show tutors">
            <button type="button" aria-pressed={!subject && !query} onClick={() => pickSubject("")}>All subjects</button>
            {topSubjects.map((s) => <button key={s} type="button" aria-pressed={low(subject) === low(s)} onClick={() => pickSubject(low(subject) === low(s) ? "" : s)}>{s}</button>)}
            <button type="button" className="is-toggle" aria-pressed={verifiedOnly} onClick={() => setVerifiedOnly((v) => !v)}><Check aria-hidden="true" />Verified only</button>
            <button type="button" className="is-toggle" aria-pressed={onlineOnly} onClick={() => setOnlineOnly((v) => !v)}><Check aria-hidden="true" />Online only</button>
          </div>
        </div>

        {choice && !query && !subject && !loading && !failed && tutors.length ? (
          <p className="hm-staff-fit" aria-live="polite">
            {matches ? <>Tutors for <b>{choice}</b> come first.</> : <>No tutor on this list fits <b>{choice}</b> yet. Our team can still find one. <Link to="/parent-enquiry" onClick={() => trackEvent("book_demo")}>Tell us what you need</Link></>}
          </p>
        ) : null}

        {loading ? (
          <ul className="hm-ids is-loading" aria-busy="true" aria-label="Loading tutors">
            {[0, 1, 2, 3].map((n) => <li key={n} className="hm-id is-ghost"><article><div className="hm-id-band" /><div className="hm-id-face"><div className="hm-id-photo" /></div><div className="hm-id-body"><b /><b /><b /></div></article></li>)}
          </ul>
        ) : failed || !tutors.length ? (
          <div className="hm-staff-empty">
            <p><strong>The tutor list isn&apos;t loading right now</strong>Tell us what your child needs, and our team sends you up to three tutor profiles.</p>
            <div>
              <Link to="/parent-enquiry" className="hm-button is-blue" onClick={() => trackEvent("book_demo")}>Tell us what you need <ArrowRight aria-hidden="true" /></Link>
              <button type="button" className="hm-button is-line" onClick={onRetry}><RotateCw aria-hidden="true" />Try again</button>
            </div>
          </div>
        ) : !list.length ? (
          <div className="hm-staff-empty">
            <p><strong>No tutors found</strong>Try another subject or area, or clear the filters.</p>
            <div>{filtered ? <button type="button" className="hm-button is-line" onClick={clear}>Clear the filters</button> : null}</div>
          </div>
        ) : (
          <>
            <div className="hm-staff-swipe">
              <p>Swipe to see more tutors</p>
              <button type="button" onClick={() => slide(-1)} aria-label="Previous tutors"><ChevronLeft aria-hidden="true" /></button>
              <button type="button" onClick={() => slide(1)} aria-label="Next tutors"><ChevronRight aria-hidden="true" /></button>
            </div>
            <ul className="hm-ids" ref={rowRef}>
              {list.slice(0, shown).map(({ t, fit }, n) => <IdCard key={t._id || n} tutor={t} fit={fit} focus={focus} order={n} onViewProfile={onViewProfile} onBook={onBook} />)}
              <li className="hm-id is-join" style={{ "--i": Math.min(shown, list.length) % 4 }}>
                <Link to="/become-a-tutor" onClick={() => trackEvent("become_tutor")}>
                  <span className="hm-id-photo" aria-hidden="true"><UserPlus /></span>
                  <strong>Your card could be here</strong>
                  <span>Teach one child at a time, at home or online, in Bangalore.</span>
                  <em>Become a tutor <ArrowRight aria-hidden="true" /></em>
                </Link>
              </li>
            </ul>
            {shown < list.length ? (
              <p className="hm-staff-more">
                <button type="button" className="hm-button is-line" onClick={more}>See more tutors <span>({list.length - shown} more)</span></button>
              </p>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
