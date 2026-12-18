import { useState } from "react";
import { Link } from "react-router-dom";
import { FileQuestion, Search, Shuffle, X } from "lucide-react";
import { CallLink, EnquiryLink, ParentPhoto, ParentShell, RichText, WhatsAppLink, otherParentPages, plainText } from "../../components/parents/shared";
import { usePicker } from "../../components/ui/usePicker";
import { PARENT_PAGES } from "../../seo/parents";
import "../../styles/parents/cabinet.css";

// FAQs for parents: a filing cabinet. Each drawer is a topic; pulling one out shows its
// hanging folders, and a folder opens to a typed answer sheet. Every drawer stays in the
// page (hidden when shut), so search engines read every answer. A search goes through
// all the files, and "Any file" opens one at random.

const page = PARENT_PAGES["/parent-faqs"];
const TOPICS = page.topics;
const byTopic = (id) => page.faqs.filter((faq) => faq.topic === id);
const fileNo = (faq) => `${TOPICS.findIndex((topic) => topic.id === faq.topic) + 1}.${byTopic(faq.topic).indexOf(faq) + 1}`;

function Folder({ faq, open, onToggle }) {
  return (
    <details className="fc-folder" open={open} onToggle={(event) => onToggle(event.currentTarget.open)}>
      <summary>
        <span className="fc-tab">File {fileNo(faq)}</span>
        <span className="fc-q">{faq.q}</span>
      </summary>
      <div className="fc-sheet">
        <p className="fc-sheet-q">{faq.q}</p>
        <p><RichText text={faq.a} /></p>
        <span className="fc-stamp" aria-hidden="true">Answered</span>
      </div>
    </details>
  );
}

function Cabinet() {
  const { picked, pick, list, tab, panel } = usePicker(TOPICS.length);
  const [openQ, setOpenQ] = useState(page.faqs[0].q);
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const found = words.length ? page.faqs.filter((faq) => words.every((word) => `${faq.q} ${plainText(faq.a)}`.toLowerCase().includes(word))) : null;
  const toggle = (q) => (isOpen) => setOpenQ((current) => (isOpen ? q : current === q ? null : current));
  const anyFile = () => {
    const faq = page.faqs[Math.floor(Math.random() * page.faqs.length)];
    setQuery("");
    pick(TOPICS.findIndex((topic) => topic.id === faq.topic));
    setOpenQ(faq.q);
  };

  return (
    <section className="fc-office" aria-labelledby="fc-files-title">
      <div className="fc-wrap">
        <h2 id="fc-files-title" className="fc-heading">The files</h2>
        <div className="fc-tools">
          <label className="fc-search">
            <Search aria-hidden="true" />
            <span className="sr-only">Search the answers</span>
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search: demo, fees, female tutor…" />
            {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear the search"><X aria-hidden="true" /></button>}
          </label>
          <button type="button" className="fc-any" onClick={anyFile}><Shuffle aria-hidden="true" />Any file</button>
          <p className="fc-count" aria-live="polite">{found ? `${found.length} ${found.length === 1 ? "file" : "files"} found` : `${page.faqs.length} files in ${TOPICS.length} drawers`}</p>
        </div>

        <div className="fc-grid">
          <div className="fc-cabinet">
            <p className="fc-plate">Parents · A to Z</p>
            <div {...list} aria-label="Drawers" className="fc-drawers">
              {TOPICS.map((topic, index) => (
                <button key={topic.id} {...tab(index)} className={`fc-drawer${picked === index && !found ? " is-out" : ""}`}>
                  <span className="fc-label"><b>{topic.label}</b><small>{byTopic(topic.id).length} files</small></span>
                  <span className="fc-handle" aria-hidden="true" />
                </button>
              ))}
            </div>
            <span className="fc-feet" aria-hidden="true" />
          </div>

          <div className="fc-open">
            {found && (
              <div className="fc-tray">
                <p className="fc-tray-head"><FileQuestion aria-hidden="true" />Search results</p>
                {found.length ? found.map((faq) => <Folder key={faq.q} faq={faq} open={openQ === faq.q} onToggle={toggle(faq.q)} />) : (
                  <p className="fc-empty">No file matches. Try another word, or ask us: <CallLink className="fc-link" /> or <WhatsAppLink className="fc-link">WhatsApp</WhatsAppLink>.</p>
                )}
              </div>
            )}
            {TOPICS.map((topic, index) => (
              <div key={topic.id} {...panel(index)} hidden={Boolean(found) || index !== picked} className="fc-tray">
                <p className="fc-tray-head">Drawer {index + 1}: {topic.label}</p>
                {byTopic(topic.id).map((faq) => <Folder key={faq.q} faq={faq} open={openQ === faq.q} onToggle={toggle(faq.q)} />)}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function ParentFaqsPage() {
  return (
    <ParentShell page={page} look="fc">
      <header className="fc-hero">
        <div className="fc-wrap fc-hero-grid">
          <div>
            <p className="fc-kicker">Office of answers</p>
            <h1>{page.h1}</h1>
            <p className="fc-intro">{page.intro}</p>
            <div className="fc-actions">
              <a href="#fc-files-title" className="fc-button">Open the files</a>
              <EnquiryLink className="fc-plain">Request a tutor</EnquiryLink>
            </div>
          </div>
          <figure className="fc-photo">
            <i className="fc-clip" aria-hidden="true" />
            <ParentPhoto name={page.photo} priority sizes="(min-width: 980px) 420px, 88vw" />
            <figcaption>Ask before you decide. That's what this cabinet is for.</figcaption>
          </figure>
        </div>
      </header>

      <Cabinet />

      <section className="fc-ask">
        <div className="fc-wrap fc-ask-grid">
          <div className="fc-memo">
            <p className="fc-memo-head"><span>Memo</span><span>To: Saraswati Tutorials</span></p>
            <h2>Not in the files?</h2>
            <p>Ask us directly. We answer calls and WhatsApp messages about tutors, classes and fees.</p>
            <div className="fc-actions">
              <CallLink className="fc-button" />
              <WhatsAppLink className="fc-plain">WhatsApp us</WhatsAppLink>
            </div>
          </div>
          <ul className="fc-more">
            {otherParentPages(page.path).map((link) => (
              <li key={link.to}><Link to={link.to}><b>{link.title}</b><small>{link.text}</small></Link></li>
            ))}
          </ul>
        </div>
      </section>
    </ParentShell>
  );
}
