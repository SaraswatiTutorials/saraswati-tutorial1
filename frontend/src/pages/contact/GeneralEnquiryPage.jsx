import { useEffect, useRef, useState } from "react";
import { Link, useNavigationType } from "react-router-dom";
import { ArrowRight, Mail } from "lucide-react";
import WhatsAppIcon from "../../components/WhatsAppIcon";
import { ContactShell, ContactText, CopyButton } from "../../components/contact/shared";
import { CITY_CONTACTS, CONTACT_PAGES } from "../../seo/contact";
import { trackEvent } from "../../utils/analytics";
import "../../styles/contact/station.css";

// General Enquiry: the enquiry counter of a railway station. Each coach of the train is a topic,
// the flap board shows pages that may answer it at once, and the question is printed on a
// ticket. It is sent from the visitor's own WhatsApp or email: this page saves nothing.

const page = CONTACT_PAGES["/general-enquiry"];
const ARRIVAL = 2800; // milliseconds, as in station.css
const FLAPS = 18; // letters on a line of the board
const LIMIT = 600; // characters in a question

// The train rolls in once. The prerendered page starts it before React does, so React's copy
// of the train joins it on the way instead of starting again.
function useArrival() {
  const firstLoad = useNavigationType() === "POP";
  const [late] = useState(() => {
    if (typeof window === "undefined" || !firstLoad) return 0;
    const painted = performance.getEntriesByName("first-contentful-paint")[0]?.startTime;
    return painted === undefined ? 0 : Math.min(ARRIVAL, performance.now() - painted);
  });
  return { animationDelay: `-${Math.round(late)}ms` };
}

const IST = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
function Clock() {
  const [time, setTime] = useState([10, 10, 0]);
  useEffect(() => {
    const read = () => setTime(IST.format(new Date()).split(":").map(Number));
    read();
    const timer = setInterval(read, 1000);
    return () => clearInterval(timer);
  }, []);
  const [hours, minutes, seconds] = time;
  return (
    <svg className="rs-clock" viewBox="-60 -60 120 120" aria-hidden="true">
      <circle r="57" className="rs-clock-rim" />
      <circle r="51" className="rs-clock-face" />
      {Array.from({ length: 12 }, (_, n) => <path key={n} d={n % 3 ? "M0-46v6" : "M0-46v11"} transform={`rotate(${n * 30})`} className="rs-clock-mark" />)}
      <path d="M0 8V-27" transform={`rotate(${(hours % 12) * 30 + minutes / 2})`} className="rs-clock-hour" />
      <path d="M0 10V-40" transform={`rotate(${minutes * 6})`} className="rs-clock-minute" />
      <path d="M0 13V-42" transform={`rotate(${seconds * 6})`} className="rs-clock-second" />
      <circle r="3.6" className="rs-clock-pin" />
    </svg>
  );
}

function Train({ topic, onPick }) {
  const arrival = useArrival();
  return (
    <fieldset className="rs-train">
      <legend>What is your question about? Pick a coach.</legend>
      <div className="rs-track">
        <div className="rs-cars" style={arrival}>
          <div className="rs-engine" aria-hidden="true"><i /><b /><u /></div>
          {page.topics.map((item) => (
            <label key={item.id} className="rs-coach">
              <input type="radio" name="rs-topic" value={item.id} checked={item.id === topic.id} onChange={() => onPick(item)} />
              <span className="rs-body">
                <i className="rs-windows" aria-hidden="true"><u /><u /><u /></i>
                <b>{item.coach}</b>
              </span>
              <span className="rs-wheels" aria-hidden="true" />
            </label>
          ))}
        </div>
      </div>
    </fieldset>
  );
}

// One line of the flap board: every letter is a card that turns over
function Flaps({ text }) {
  return (
    <span className="rs-flaps">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {[...text.padEnd(FLAPS)].map((letter, n) => <i key={`${n}${letter}${text}`} style={{ animationDelay: `${n * 24}ms` }}>{letter}</i>)}
      </span>
    </span>
  );
}

function Board({ topic }) {
  return (
    <section className="rs-board" aria-labelledby="rs-board-title">
      <div className="rs-wrap">
        <header>
          <h2 id="rs-board-title">It may already be answered here</h2>
          <p>{topic.about}</p>
        </header>
        <ul>
          {topic.trains.map((train, n) => (
            <li key={n}>
              <Link to={train.to}>
                <Flaps text={train.board} />
                <small>{train.text}</small>
                <ArrowRight aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const stampDate = () => new Date().toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric" }).toUpperCase();

function Ticket({ topic, name, person, city, question, sent }) {
  const [date, setDate] = useState("");
  useEffect(() => setDate(stampDate()), []);
  return (
    <div className={`rs-ticket${sent ? " is-punched" : ""}`} aria-hidden="true">
      <p className="rs-ticket-head"><span>Saraswati Tutorials</span><span>{date}</span></p>
      <p className="rs-ticket-route"><span>{name || "Your name"}</span><i /><span>{city.name}</span></p>
      <p className="rs-ticket-topic">{topic.about}</p>
      <p className={`rs-ticket-text${question ? "" : " is-empty"}`}>{question || "Your question is printed here as you write it."}</p>
      <p className="rs-ticket-foot"><span>{person}</span><span>One question</span><span>₹0</span></p>
      {sent && <b className="rs-ticket-stamp">{sent === "email" ? "Email" : "WhatsApp"} opened</b>}
    </div>
  );
}

function Choice({ legend, name, options, value, onChange }) {
  return (
    <fieldset className="rs-choice">
      <legend>{legend}</legend>
      <div>
        {options.map((option) => (
          <label key={option}>
            <input type="radio" name={name} checked={option === value} onChange={() => onChange(option)} />
            <span>{option}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Counter({ topic }) {
  const [name, setName] = useState("");
  const [person, setPerson] = useState(page.people[0]);
  const [cityName, setCityName] = useState(CITY_CONTACTS[0].name);
  const [question, setQuestion] = useState("");
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(null); // "whatsapp" or "email" once that app was opened
  const nameBox = useRef(null);
  const questionBox = useRef(null);

  const city = CITY_CONTACTS.find((item) => item.name === cityName);
  const cleanName = name.trim().replace(/\s+/g, " ");
  const cleanQuestion = question.trim();
  const nameError = cleanName.length < 2 ? "Write your name, so we know who is asking." : "";
  const questionError = cleanQuestion.length < 10 ? "Write your question in a few words." : "";
  const title = `General enquiry: ${topic.about}`;
  const lines = [`Name: ${cleanName}${person === "Someone else" ? "" : ` (${person.toLowerCase()})`}`, `City: ${city.name}`, "", cleanQuestion];
  const whatsapp = `${city.whatsapp}?text=${encodeURIComponent([title, ...lines].join("\n"))}`;
  const email = `mailto:${city.email}?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(lines.join("\r\n"))}`;

  // The buttons are plain links, so no browser blocks them; an empty form stops them
  const send = (event, how) => {
    if (nameError || questionError) {
      event.preventDefault();
      setTried(true);
      (nameError ? nameBox : questionBox).current.focus();
      return;
    }
    if (how === "whatsapp") trackEvent("whatsapp_click");
    setSent(how);
  };
  const change = (set) => (event) => { set(event.target.value); setSent(null); };
  const again = () => { setQuestion(""); setSent(null); setTried(false); questionBox.current.focus(); };

  return (
    <section className="rs-counter" aria-labelledby="rs-slip-title">
      <div className="rs-wrap rs-desk">
        <form className="rs-slip" onSubmit={(event) => event.preventDefault()} noValidate>
          <header>
            <h2 id="rs-slip-title">Enquiry slip</h2>
            <p>About: <b>{topic.about}</b></p>
          </header>
          <div className="rs-field">
            <label htmlFor="rs-name">Your name</label>
            <input ref={nameBox} id="rs-name" type="text" autoComplete="name" maxLength={60} value={name} onChange={change(setName)} aria-invalid={tried && Boolean(nameError)} aria-describedby={tried && nameError ? "rs-name-error" : undefined} />
            {tried && nameError && <p className="rs-error" id="rs-name-error">{nameError}</p>}
          </div>
          <Choice legend="You are a" name="rs-person" options={page.people} value={person} onChange={(value) => { setPerson(value); setSent(null); }} />
          <Choice legend="Your city" name="rs-city" options={CITY_CONTACTS.map((item) => item.name)} value={cityName} onChange={(value) => { setCityName(value); setSent(null); }} />
          <div className="rs-field">
            <label htmlFor="rs-question">Your question</label>
            <p className="rs-hint" id="rs-hint">{topic.hint}</p>
            <textarea ref={questionBox} id="rs-question" rows={5} maxLength={LIMIT} value={question} onChange={change(setQuestion)} aria-invalid={tried && Boolean(questionError)} aria-describedby={`rs-hint${tried && questionError ? " rs-question-error" : ""}`} />
            {question.length > LIMIT - 120 && <p className="rs-hint">{LIMIT - question.length} letters left</p>}
            {tried && questionError && <p className="rs-error" id="rs-question-error">{questionError}</p>}
          </div>
        </form>

        <div className="rs-window">
          <Ticket topic={topic} name={cleanName} person={person} city={city} question={cleanQuestion} sent={sent} />
          <div className="rs-send">
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="rs-button is-green" onClick={(event) => send(event, "whatsapp")}><WhatsAppIcon /> Send on WhatsApp</a>
            <a href={email} className="rs-button" onClick={(event) => send(event, "email")}><Mail aria-hidden="true" /> Send by email</a>
          </div>
          <div role="status">
            {sent && (
              <div className="rs-sent">
                <p><b>One more step.</b> {sent === "email" ? "Your email app" : "WhatsApp"} should be open now, with your question written in. Press send there, and it reaches us.</p>
                <div>
                  <CopyButton text={[title, ...lines].join("\n")} className="rs-button is-plain">Didn&apos;t open? Copy it</CopyButton>
                  <button type="button" className="rs-button is-plain" onClick={again}>Ask another</button>
                </div>
              </div>
            )}
          </div>
          {!sent && <p className="rs-note">It opens your own WhatsApp or email with the question written in. This page does not save what you type.</p>}
        </div>
      </div>
    </section>
  );
}

export default function GeneralEnquiryPage() {
  const [topic, setTopic] = useState(page.topics[0]);
  return (
    <ContactShell page={page} look="rs">
      <section className="rs-platform">
        <div className="rs-wrap rs-top">
          <div className="rs-sign">
            <p lang="kn">ಸಾಮಾನ್ಯ ವಿಚಾರಣೆ</p>
            <p lang="hi">सामान्य पूछताछ</p>
            <h1>{page.h1}</h1>
            <small>Saraswati Tutorials, Bangalore and Mumbai</small>
          </div>
          <div className="rs-aside">
            <Clock />
            <p>{page.intro}</p>
          </div>
        </div>
        <Train topic={topic} onPick={setTopic} />
        <div className="rs-edge" aria-hidden="true" />
      </section>

      <Counter topic={topic} />
      <Board topic={topic} />

      <section className="rs-wrap rs-others">
        <h2>{page.counters.heading}</h2>
        <ul>
          {page.counters.list.map((item, n) => (
            <li key={item.title}>
              <span aria-hidden="true">{n + 2}</span>
              <h3>{item.title}</h3>
              <p><ContactText text={item.text} /></p>
              <Link to={item.to}>{item.action} <ArrowRight aria-hidden="true" /></Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="rs-wrap rs-faqs">
        <h2>Good to know</h2>
        <dl>{page.faqs.map((faq) => <div key={faq.q}><dt>{faq.q}</dt><dd><ContactText text={faq.a} linkClassName="rs-link" /></dd></div>)}</dl>
      </section>
    </ContactShell>
  );
}
