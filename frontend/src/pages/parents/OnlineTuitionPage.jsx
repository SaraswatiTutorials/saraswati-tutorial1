import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Hand, Mic, MicOff, MonitorUp, PhoneOff, Video, VideoOff } from "lucide-react";
import { EnquiryLink, ParentPhoto, ParentShell, RichText, WhatsAppLink, otherParentPages, rupees } from "../../components/parents/shared";
import { LINK_PAGES, SEO_PAGES } from "../../seo/content";
import { BOARD_CHOICES, CLASS_CHOICES, ONLINE_EXTRAS } from "../../seo/parents";
import { ONLINE_TUITION_PATH } from "../../seo/routes";
import { feeFrom } from "../../seo/fees";
import "../../styles/parents/videocall.css";

// Online Tuition: a video call. The page's text stays in seo/content.js (it is one of the
// tuition pages); this design adds a call window whose buttons work, a setup check, and the
// home and online fees side by side, from the fee engine.

const page = SEO_PAGES[ONLINE_TUITION_PATH];
const extras = ONLINE_EXTRAS;

function CallWindow() {
  const [mic, setMic] = useState(true);
  const [camera, setCamera] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [hand, setHand] = useState(false);
  const [ended, setEnded] = useState(false);
  const status = ended ? "Call ended" : sharing ? "The tutor is sharing a worked example" : hand ? "Hand raised: the tutor stops to explain" : "Live, one-to-one";

  return (
    <div className="vc-window">
      <p className="vc-titlebar"><i aria-hidden="true" /><i aria-hidden="true" /><i aria-hidden="true" /><span>Maths · Class 10 · One-to-one</span></p>
      <div className="vc-stage">
        <figure className={`vc-tile is-tutor${sharing ? " is-small" : ""}`}>
          <ParentPhoto name={extras.photo} priority sizes="(min-width: 980px) 620px, 92vw" />
          <figcaption>Tutor</figcaption>
        </figure>
        {sharing && (
          <div className="vc-share" aria-label="Shared screen: solving x squared minus 5x plus 6 equals 0">
            <p className="vc-share-title">Solve x² − 5x + 6 = 0</p>
            <ol>
              <li>x² − 3x − 2x + 6 = 0</li>
              <li>x(x − 3) − 2(x − 3) = 0</li>
              <li>(x − 3)(x − 2) = 0</li>
              <li><b>x = 3 or x = 2</b></li>
            </ol>
          </div>
        )}
        <div className={`vc-tile is-self${camera ? "" : " is-off"}`}>
          <span className="vc-avatar" aria-hidden="true">You</span>
          <span className="vc-self-name">Your child {mic ? null : <MicOff aria-label="muted" />}</span>
          {hand && <span className="vc-hand" aria-hidden="true">✋</span>}
        </div>
        {ended && (
          <div className="vc-ended">
            <p>That was only a pretend call.</p>
            <p className="vc-ended-big">Want a real one? The first demo class is free.</p>
            <div className="vc-ended-actions">
              <EnquiryLink className="vc-button">Book the free demo</EnquiryLink>
              <button type="button" className="vc-button is-ghost" onClick={() => setEnded(false)}>Rejoin</button>
            </div>
          </div>
        )}
      </div>
      <div className="vc-bar" role="group" aria-label="Call buttons: try them">
        <button type="button" aria-pressed={!mic} onClick={() => setMic((on) => !on)} className={mic ? "" : "is-off"} disabled={ended}>{mic ? <Mic aria-hidden="true" /> : <MicOff aria-hidden="true" />}<span>{mic ? "Mute" : "Unmute"}</span></button>
        <button type="button" aria-pressed={!camera} onClick={() => setCamera((on) => !on)} className={camera ? "" : "is-off"} disabled={ended}>{camera ? <Video aria-hidden="true" /> : <VideoOff aria-hidden="true" />}<span>{camera ? "Camera" : "Camera off"}</span></button>
        <button type="button" aria-pressed={sharing} onClick={() => setSharing((on) => !on)} className={sharing ? "is-on" : ""} disabled={ended}><MonitorUp aria-hidden="true" /><span>{sharing ? "Stop sharing" : "Share"}</span></button>
        <button type="button" aria-pressed={hand} onClick={() => setHand((on) => !on)} className={hand ? "is-on" : ""} disabled={ended}><Hand aria-hidden="true" /><span>{hand ? "Lower hand" : "Raise hand"}</span></button>
        <button type="button" onClick={() => setEnded(true)} className="is-end" disabled={ended}><PhoneOff aria-hidden="true" /><span>End</span></button>
      </div>
      <p className="vc-status" aria-live="polite">{status}</p>
    </div>
  );
}

function SetupCheck() {
  const [ticked, setTicked] = useState([]);
  const toggle = (id) => setTicked((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));
  const done = ticked.length === extras.setup.length;
  return (
    <section className="vc-setup" aria-labelledby="vc-setup-title">
      <div className="vc-wrap">
        <p className="vc-kicker">Before the first class</p>
        <h2 id="vc-setup-title" className="vc-heading">Check your setup</h2>
        <div className="vc-setup-grid">
          <ul className="vc-checks">
            {extras.setup.map((item) => {
              const on = ticked.includes(item.id);
              return (
                <li key={item.id}>
                  <button type="button" aria-pressed={on} onClick={() => toggle(item.id)} className={on ? "is-on" : ""}>
                    <span className="vc-box" aria-hidden="true">{on && <Check />}</span>
                    <span><b>{item.title}</b><small>{item.text}</small></span>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className={`vc-meter${done ? " is-done" : ""}`} style={{ "--p": ticked.length / extras.setup.length }}>
            <div className="vc-ring" aria-hidden="true"><span>{ticked.length}/{extras.setup.length}</span></div>
            <p aria-live="polite">{done ? "All set. Your child is ready for online classes." : "Tap each one you have ready."}</p>
            {done && <EnquiryLink className="vc-button">Book the free demo</EnquiryLink>}
          </div>
        </div>
      </div>
    </section>
  );
}

function FeeCompare() {
  const [grade, setGrade] = useState("10");
  const [board, setBoard] = useState("CBSE");
  const degree = grade === "Degree Courses";
  const home = feeFrom(grade, degree ? "CBSE" : board, false);
  const online = feeFrom(grade, degree ? "CBSE" : board, true);
  const less = home && online ? Math.round((1 - online / home) * 100) : null;
  return (
    <section className="vc-compare" aria-labelledby="vc-compare-title">
      <div className="vc-wrap">
        <p className="vc-kicker">Home or online</p>
        <h2 id="vc-compare-title" className="vc-heading">The same class, side by side</h2>
        <div className="vc-compare-grid">
          <div className="vc-pickers">
            <fieldset>
              <legend>Class</legend>
              <div className="vc-chips">
                {CLASS_CHOICES.map((item) => <label key={item.value} className="vc-chip"><input type="radio" name="vc-class" checked={grade === item.value} onChange={() => setGrade(item.value)} /><span>{item.short}</span></label>)}
              </div>
            </fieldset>
            {!degree && (
              <fieldset>
                <legend>Board</legend>
                <div className="vc-chips">
                  {BOARD_CHOICES.map((item) => <label key={item.value} className="vc-chip"><input type="radio" name="vc-board" checked={board === item.value} onChange={() => setBoard(item.value)} /><span>{item.label}</span></label>)}
                </div>
              </fieldset>
            )}
          </div>
          <div className="vc-bars">
            <div className="vc-bar-row">
              <p><span>At home</span><b>from {home ? rupees(home) : "—"}</b></p>
              <i style={{ "--w": 1 }} aria-hidden="true" />
            </div>
            <div className="vc-bar-row is-online">
              <p><span>Online</span><b>from {online ? rupees(online) : "—"}</b></p>
              <i style={{ "--w": home && online ? online / home : 0 }} aria-hidden="true" />
            </div>
            <p className="vc-saving" aria-live="polite">{less ? `Online is ${less}% less: ${rupees(home - online)} a month saved.` : ""}</p>
            <p className="vc-small">The lowest monthly fee for one student, over all plans and schedules. <Link to="/plans-and-fees">Plans & Fees</Link> works out yours.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Slide({ section, index }) {
  return (
    <article className="vc-slide">
      <p className="vc-slide-bar"><span>Slide {index + 1}</span></p>
      <div className="vc-slide-body">
        <h2>{section.heading}</h2>
        {section.paragraphs?.map((text) => <p key={text}><RichText text={text} /></p>)}
        {section.list && <ul>{section.list.map((item) => <li key={item}><RichText text={item} /></li>)}</ul>}
        {section.table && (
          <div className="vc-table">
            <table>
              <thead><tr>{section.table.head.map((cell) => <th key={cell} scope="col">{cell}</th>)}</tr></thead>
              <tbody>{section.table.rows.map((row) => <tr key={row[0]}>{row.map((cell, cellIndex) => (cellIndex ? <td key={cellIndex}>{cell}</td> : <th key={cellIndex} scope="row">{cell}</th>))}</tr>)}</tbody>
            </table>
          </div>
        )}
      </div>
    </article>
  );
}

export default function OnlineTuitionPage() {
  return (
    <ParentShell page={page} look="vc" photo={extras.photo}>
      <header className="vc-hero">
        <div className="vc-wrap vc-hero-grid">
          <div>
            <p className="vc-kicker"><span className="vc-live" aria-hidden="true" />{page.eyebrow}</p>
            <h1>{page.h1}</h1>
            {page.intro.map((text) => <p key={text} className="vc-intro"><RichText text={text} /></p>)}
            <div className="vc-actions">
              <EnquiryLink className="vc-button">Book the free demo</EnquiryLink>
              <WhatsAppLink className="vc-plain">Ask on WhatsApp</WhatsAppLink>
            </div>
          </div>
          <CallWindow />
        </div>
        <div className="vc-wrap">
          <dl className="vc-glance">
            {page.glance.map((item) => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}
          </dl>
        </div>
      </header>

      <SetupCheck />
      <FeeCompare />

      <section className="vc-slides" aria-label="More about online tuition">
        <div className="vc-wrap">
          {page.sections.map((section, index) => <Slide key={section.heading} section={section} index={index} />)}
        </div>
      </section>

      <section className="vc-qa" aria-labelledby="vc-qa-title">
        <div className="vc-wrap vc-qa-grid">
          <div>
            <p className="vc-kicker">Q&amp;A</p>
            <h2 id="vc-qa-title" className="vc-heading">Questions parents ask</h2>
            <p className="vc-small">More answers in the <Link to="/parent-faqs">parents' FAQs</Link>.</p>
          </div>
          <div className="vc-qa-list">
            {page.faqs.map((faq) => (
              <details key={faq.q}>
                <summary>{faq.q}</summary>
                <p><RichText text={faq.a} /></p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <nav className="vc-more" aria-label="More for parents">
        <div className="vc-wrap">
          <ul>
            {otherParentPages(page.path).map((link) => (
              <li key={link.to}><Link to={link.to}><b>{link.title}</b><small>{link.text}</small></Link></li>
            ))}
          </ul>
          <p className="vc-related">
            <span>Related:</span>
            {page.related.filter((path) => LINK_PAGES[path]).map((path) => <Link key={path} to={path}>{LINK_PAGES[path].linkLabel || LINK_PAGES[path].h1}</Link>)}
          </p>
        </div>
      </nav>
    </ParentShell>
  );
}
