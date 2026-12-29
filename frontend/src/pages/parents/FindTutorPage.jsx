import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Copy } from "lucide-react";
import { CallLink, EnquiryLink, ParentPhoto, ParentShell, RichText, WhatsAppLink, otherParentPages, rupees } from "../../components/parents/shared";
import { AREAS, BOARD_CHOICES, CLASS_CHOICES, PARENT_PAGES, PARENTS_UPDATED, SUBJECT_CHOICES } from "../../seo/parents";
import { feeFrom } from "../../seo/fees";
import "../../styles/parents/classifieds.css";

// Find a Tutor: the classifieds page of a newspaper. The parent writes a "Tutor wanted" ad
// by tapping choices; the ad sets itself in type, can be copied or sent on WhatsApp from the
// parent's own phone, and the price guide under it comes from the fee engine.

const page = PARENT_PAGES["/find-a-tutor"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const [YEAR, MONTH, DAY] = PARENTS_UPDATED.split("-").map(Number);
const EDITION = `${DAY} ${MONTHS[MONTH - 1]} ${YEAR}`;
const PLACES = [...AREAS.map((area) => area.name), "Another area"];

const joinAnd = (list) => (list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`);

function adText({ grade, board, subjects, online, place, days }) {
  const level = CLASS_CHOICES.find((item) => item.value === grade);
  const boardLabel = BOARD_CHOICES.find((item) => item.value === board)?.label;
  const student = grade === "Degree Courses" ? "a degree student" : `a ${level.label} ${boardLabel} student`;
  const subject = joinAnd(subjects);
  const tutor = subject ? `${/^[AEIOU]/.test(subject) ? "an" : "a"} ${subject} tutor` : "a tutor";
  const where = online ? "for live one-to-one online classes" : place === "Another area" ? "at our home in Bangalore" : `at our home in ${place}`;
  return `${tutor} for ${student}, ${where}, ${days} days a week.`;
}

function Chips({ legend, children, note }) {
  return (
    <fieldset className="cl-field">
      <legend>{legend}</legend>
      {note && <p className="cl-note">{note}</p>}
      <div className="cl-chips">{children}</div>
    </fieldset>
  );
}

function Chip({ type = "radio", name, checked, onChange, children }) {
  return (
    <label className="cl-chip">
      <input type={type} name={name} checked={checked} onChange={onChange} />
      <span>{children}</span>
    </label>
  );
}

function AdWriter() {
  const [grade, setGrade] = useState("8");
  const [board, setBoard] = useState("CBSE");
  const [subjects, setSubjects] = useState(["Maths", "Science"]);
  const [online, setOnline] = useState(false);
  const [place, setPlace] = useState("Koramangala");
  const [days, setDays] = useState(3);
  const [copied, setCopied] = useState(false);

  const degree = grade === "Degree Courses";
  const text = adText({ grade, board, subjects, online, place, days });
  const ready = subjects.length > 0;
  const words = `Wanted: ${text}`.split(/\s+/).length;
  const fee = feeFrom(grade, degree ? "CBSE" : board, online);
  const toggleSubject = (subject) => setSubjects((list) => (list.includes(subject) ? list.filter((item) => item !== subject) : [...list, subject]));
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`Wanted: ${text}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="cl-writer" aria-labelledby="cl-writer-title">
      <div className="cl-wrap">
        <header className="cl-section-head">
          <p>Classifieds · Tuition</p>
          <h2 id="cl-writer-title">Write your ad</h2>
        </header>
        <div className="cl-writer-grid">
          <form className="cl-form" onSubmit={(event) => event.preventDefault()}>
            <Chips legend="Class">
              {CLASS_CHOICES.map((item) => <Chip key={item.value} name="cl-class" checked={grade === item.value} onChange={() => setGrade(item.value)}>{item.short}</Chip>)}
            </Chips>
            {!degree && (
              <Chips legend="Board">
                {BOARD_CHOICES.map((item) => <Chip key={item.value} name="cl-board" checked={board === item.value} onChange={() => setBoard(item.value)}>{item.label}</Chip>)}
              </Chips>
            )}
            <Chips legend="Subjects" note="Tap as many as you need.">
              {SUBJECT_CHOICES.map((subject) => <Chip key={subject} type="checkbox" checked={subjects.includes(subject)} onChange={() => toggleSubject(subject)}>{subject}</Chip>)}
            </Chips>
            <Chips legend="Where">
              <Chip name="cl-where" checked={!online} onChange={() => setOnline(false)}>At our home</Chip>
              <Chip name="cl-where" checked={online} onChange={() => setOnline(true)}>Online</Chip>
            </Chips>
            {!online && (
              <Chips legend="Area">
                {PLACES.map((name) => <Chip key={name} name="cl-area" checked={place === name} onChange={() => setPlace(name)}>{name}</Chip>)}
              </Chips>
            )}
            <Chips legend="Days a week">
              {[3, 5].map((count) => <Chip key={count} name="cl-days" checked={days === count} onChange={() => setDays(count)}>{count} days</Chip>)}
            </Chips>
          </form>

          <div className="cl-column">
            <p className="cl-column-head">Tuition wanted</p>
            <div className={`cl-ad${ready ? " is-ready" : ""}`}>
              {ready && (
                <svg key={text} className="cl-circle" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M206 14C110 10 24 44 16 130c-8 92 92 152 214 148 112-4 160-66 154-146C378 54 300 12 176 22" />
                </svg>
              )}
              <p className="cl-ad-text" aria-live="polite">
                <b>WANTED</b> {ready ? text : "Pick at least one subject, and your ad appears here."}
              </p>
              <p className="cl-ad-foot"><span>{online ? "Online" : "Bangalore"}</span><span>Replies: Saraswati Tutorials</span></p>
            </div>
            <dl className="cl-rates">
              <div><dt>Words</dt><dd>{ready ? words : "—"}</dd></div>
              <div><dt>Cost to send</dt><dd>₹0</dd></div>
              <div><dt>{online ? "Online fees from" : "Home fees from"}</dt><dd>{fee ? `${rupees(fee)}/month` : "—"}</dd></div>
            </dl>
            <p className="cl-small">The fee guide is the lowest monthly fee for this class and board. <Link to="/plans-and-fees">Plans & Fees</Link> works out yours.</p>
            {ready ? (
              <div className="cl-send">
                <WhatsAppLink className="cl-button" text={`Hello Saraswati Tutorials. Wanted: ${text}`}>Send it on WhatsApp</WhatsAppLink>
                <button type="button" className="cl-button is-plain" onClick={copy}>
                  {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                  {copied ? "Copied" : "Copy the ad"}
                </button>
              </div>
            ) : null}
            <p className="cl-small">WhatsApp opens on your own phone, with the ad written in. Nothing is sent from this page. Or use the <EnquiryLink className="cl-link">enquiry form</EnquiryLink>.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function FindTutorPage() {
  return (
    <ParentShell page={page} look="cl" photo="tutor-home">
      <header className="cl-hero">
        <div className="cl-wrap">
          <div className="cl-masthead">
            <span>Bangalore edition</span>
            <p className="cl-paper-name">The Tuition Classifieds</p>
            <span>{EDITION}</span>
          </div>
          <p className="cl-strap"><span>Saraswati Tutorials</span><span>Home and online tutors</span><span>Classes 1 to 12 and degree</span></p>
          <div className="cl-front">
            <div>
              <p className="cl-kicker">Tutor wanted?</p>
              <h1>{page.h1}</h1>
              <p className="cl-deck">{page.intro}</p>
              <div className="cl-actions">
                <a href="#cl-writer-title" className="cl-button">Write the ad</a>
                <CallLink className="cl-link" />
              </div>
            </div>
            <figure className="cl-photo">
              <ParentPhoto name={page.photo} priority sizes="(min-width: 980px) 390px, 90vw" />
              <figcaption>Looking for the right tutor? Start with what your child needs.</figcaption>
            </figure>
          </div>
        </div>
      </header>

      <AdWriter />

      <section className="cl-replies" aria-labelledby="cl-next-title">
        <div className="cl-wrap">
          <header className="cl-section-head">
            <p>Replies</p>
            <h2 id="cl-next-title">{page.next.heading}</h2>
          </header>
          <ol className="cl-envelopes">
            {page.next.steps.map((step, index) => (
              <li key={step.title}>
                <span className="cl-stamp" aria-hidden="true">{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="cl-notices">
        <div className="cl-wrap cl-notice-grid">
          <article>
            <h2>{page.checks.heading}</h2>
            <ul>{page.checks.list.map((item) => <li key={item}><RichText text={item} /></li>)}</ul>
          </article>
          <article>
            <h2>{page.asks.heading}</h2>
            <ul>{page.asks.list.map((item) => <li key={item}>{item}</li>)}</ul>
            <p className="cl-small">Availability depends on the subject, locality and schedule.</p>
          </article>
          <article>
            <h2>Readers ask</h2>
            <dl className="cl-faqs">
              {page.faqs.map((faq) => (
                <div key={faq.q}>
                  <dt>{faq.q}</dt>
                  <dd><RichText text={faq.a} /></dd>
                </div>
              ))}
            </dl>
          </article>
        </div>
      </section>

      <nav className="cl-index" aria-labelledby="cl-index-title">
        <div className="cl-wrap">
          <h2 id="cl-index-title">Inside this edition</h2>
          <ol>
            {otherParentPages(page.path).map((link, index) => (
              <li key={link.to}>
                <Link to={link.to}><span>{link.title}</span><i aria-hidden="true" /><b>p. {index + 2}</b></Link>
                <small>{link.text}</small>
              </li>
            ))}
          </ol>
        </div>
      </nav>
    </ParentShell>
  );
}
