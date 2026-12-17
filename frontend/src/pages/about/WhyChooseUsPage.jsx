import { useState } from "react";
import { Link } from "react-router-dom";
import { AboutPhoto, AboutShell, BookLink, CallLink, Faqs, RichText, TextLink, WhatsAppLink, otherPages } from "../../components/about/shared";
import { usePicker } from "../../components/ui/usePicker";
import { ABOUT_PAGES } from "../../seo/about";
import "../../styles/about/report.css";

// Why Choose Us: a school progress report, written about us. Each reason comes with a way to
// check it, the class teacher's remark is in red ink and the parent signs by booking a demo.
// Then a picker of family situations, an honest comparison, and a checklist to tick.

const page = ABOUT_PAGES["/why-choose-us"];

// A tick in red pen
const Tick = ({ className = "rc-tick" }) => (
  <svg className={className} viewBox="0 0 40 32" aria-hidden="true"><path d="M4 18c4 3 7 6 9.5 10C19.5 16 26.5 9 36 4" /></svg>
);

function Hero() {
  return (
    <header className="rc-hero">
      <div className="rc-wrap">
        <div className="rc-cover">
          <div className="rc-crest">
            <img src="/logo.png" alt="" width="72" height="72" />
            <div>
              <p className="rc-school">Saraswati Tutorials</p>
              <p className="rc-motto">Beyond Tuition · Bangalore and Mumbai</p>
            </div>
            <p className="rc-title-tag">Progress report</p>
          </div>
          <div className="rc-cover-grid">
            <div>
              <h1>{page.h1}</h1>
              <p className="rc-lead">{page.intro}</p>
              <dl className="rc-fields">
                <div><dt>Student</dt><dd className="rc-hand">Your child</dd></div>
                <div><dt>Class</dt><dd className="rc-hand">1 to 12, or a degree</dd></div>
                <div><dt>Board</dt><dd className="rc-hand">Any of six</dd></div>
              </dl>
              <div className="rc-actions">
                <BookLink className="rc-button" />
                <a href="#report" className="rc-plain">Read the report</a>
              </div>
            </div>
            <figure className="rc-photo">
              <AboutPhoto name={page.photo.name} priority sizes="(min-width: 960px) 460px, 92vw" />
              <figcaption>{page.photo.caption}</figcaption>
            </figure>
          </div>
        </div>
      </div>
    </header>
  );
}

function Report() {
  return (
    <section id="report" className="rc-report" aria-labelledby="rc-report-title">
      <div className="rc-wrap">
        <h2 id="rc-report-title">The report card</h2>
        <p className="rc-sub">Nine things parents look for: what we do about each, and how you can check it yourself.</p>
        <div className="rc-sheet">
          <table className="rc-table rc-marks">
            <thead>
              <tr><th scope="col">Subject</th><th scope="col">What parents look for</th><th scope="col">What we do</th><th scope="col">How to check it</th></tr>
            </thead>
            <tbody>
              {page.report.map((row) => (
                <tr key={row.subject}>
                  <th scope="row">{row.subject}</th>
                  <td className="rc-wants">{row.wants}</td>
                  <td>{row.we}</td>
                  <td className="rc-check"><RichText text={row.check} linkClassName="rc-link" /><Tick /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="rc-remarks">
            <p className="rc-remarks-label">Class teacher's remarks</p>
            <p className="rc-hand rc-red">{page.remark}</p>
            <div className="rc-signs">
              <p><span className="rc-hand">Team Saraswati</span><small>Signature of class teacher</small></p>
              <p><BookLink className="rc-sign-here">Book the free demo</BookLink><small>Signature of parent</small></p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Homes() {
  const { list, tab, panel } = usePicker(page.homes.length);
  return (
    <section className="rc-homes" aria-labelledby="rc-homes-title">
      <div className="rc-wrap">
        <h2 id="rc-homes-title">Does this sound like your home?</h2>
        <p className="rc-sub">Pick the one that fits. Each answer says what we would do.</p>
        <div className="rc-homes-grid">
          <div {...list} aria-labelledby="rc-homes-title" className="rc-notes">
            {page.homes.map((home, index) => (
              <button key={home.id} {...tab(index)} className="rc-note">{home.says}</button>
            ))}
          </div>
          {page.homes.map((home, index) => (
            <div key={home.id} {...panel(index)} className="rc-answer">
              <AboutPhoto name={home.photo} sizes="(min-width: 960px) 240px, 40vw" />
              <div>
                <p className="rc-answer-label">Our answer</p>
                <h3>{home.says}</h3>
                <p>{home.answer}</p>
                <p className="rc-answer-links">
                  {home.links.map((link) => <TextLink key={link.to} link={link} className="rc-link" />)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Compare() {
  const { compare } = page;
  return (
    <section className="rc-compare" aria-labelledby="rc-compare-title">
      <div className="rc-wrap">
        <h2 id="rc-compare-title">Three ways to find help, side by side</h2>
        <p className="rc-sub">Coaching centres and private tutors differ a lot, so read the last two columns as “usually”.</p>
        <div className="rc-sheet">
          <table className="rc-table rc-vs">
            <thead>
              <tr>
                <td />
                {compare.head.slice(1).map((label, index) => <th key={label} scope="col" className={index === 0 ? "is-us" : undefined}>{label}</th>)}
              </tr>
            </thead>
            <tbody>
              {compare.rows.map(([label, ...cells]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {cells.map((cell, index) => (
                    <td key={compare.head[index + 1]} data-label={compare.head[index + 1]} className={index === 0 ? "is-us" : undefined}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="rc-aside">{compare.note}</p>
      </div>
    </section>
  );
}

function Checklist() {
  const [ticked, setTicked] = useState([]);
  const toggle = (index) => setTicked((list) => (list.includes(index) ? list.filter((item) => item !== index) : [...list, index]));
  const total = page.checklist.length;
  return (
    <section className="rc-list" aria-labelledby="rc-list-title">
      <div className="rc-wrap rc-narrow">
        <h2 id="rc-list-title">How to choose the best home tutor in Bangalore</h2>
        <p className="rc-sub">Six questions to ask any tutor or tuition service, us included. Tick them off as you go.</p>
        <ul className="rc-ticks">
          {page.checklist.map((text, index) => (
            <li key={text}>
              <label>
                <input type="checkbox" checked={ticked.includes(index)} onChange={() => toggle(index)} />
                <span className="rc-box" aria-hidden="true"><Tick className="rc-box-tick" /></span>
                <span>{text}</span>
              </label>
            </li>
          ))}
        </ul>
        <p className="rc-count" aria-live="polite">{ticked.length === total ? "All six asked. Now compare the answers." : `${ticked.length} of ${total} asked`}</p>
      </div>
    </section>
  );
}

function Questions() {
  return (
    <section className="rc-faq" aria-labelledby="rc-faq-title">
      <div className="rc-wrap rc-narrow">
        <h2 id="rc-faq-title">Questions parents ask before choosing</h2>
        <Faqs faqs={page.faqs} className="rc-faqs" linkClassName="rc-link" />
      </div>
    </section>
  );
}

function Next() {
  return (
    <section className="rc-next" aria-labelledby="rc-next-title">
      <div className="rc-wrap">
        <h2 id="rc-next-title">Read on</h2>
        <ul>
          {otherPages(page.path).map((link) => (
            <li key={link.to}>
              <Link to={link.to} className="rc-slip">
                <img src={link.photo} alt="" width="96" height="72" loading="lazy" />
                <span><strong>{link.title}</strong>{link.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Closing() {
  return (
    <section className="rc-close" aria-labelledby="rc-close-title">
      <div className="rc-wrap rc-narrow">
        <h2 id="rc-close-title">Judge us on the demo class</h2>
        <p>Tell us about your child. We send up to three tutor profiles, and the first demo class is free.</p>
        <div className="rc-actions">
          <BookLink className="rc-button" />
          <WhatsAppLink className="rc-plain" />
          <CallLink className="rc-plain" />
        </div>
      </div>
    </section>
  );
}

export default function WhyChooseUsPage() {
  return (
    <AboutShell page={page} look="rc">
      <Hero />
      <Report />
      <Homes />
      <Compare />
      <Checklist />
      <Questions />
      <Next />
      <Closing />
    </AboutShell>
  );
}
