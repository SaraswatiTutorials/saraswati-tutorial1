import { useState } from "react";
import { Link } from "react-router-dom";
import { AboutPhoto, AboutShell, BookLink, CallLink, Faqs, TextLink, WhatsAppLink, otherPages } from "../../components/about/shared";
import AreaMap from "../../components/about/AreaMap";
import { ABOUT_PAGES, NUMBERS } from "../../seo/about";
import { CONTACT, OFFER } from "../../seo/site";
import "../../styles/about/letter.css";

// About Saraswati Tutorials: a writing desk. Two prints and a note in the hero, rubber
// stamps for the numbers, a letter to parents on our letterhead, a dictionary page for our
// name, a folded map of the areas we serve, postcards from Bangalore and Mumbai, a visiting
// card that turns over, and envelopes for the pages to read next.

const page = ABOUT_PAGES["/about-us"];
const TURNS = ["-2deg", "1.5deg", "-1deg", "2.2deg"];

function Hero() {
  return (
    <header className="ab-hero">
      <div className="ab-wrap ab-hero-grid">
        <div>
          <p className="ab-eyebrow">Home and online tuition · Bangalore and Mumbai</p>
          <h1><span>About </span>Saraswati Tutorials</h1>
          <p className="ab-lead">{page.intro}</p>
          <div className="ab-actions">
            <BookLink className="ab-button" />
            <a href="#letter" className="ab-plain">Read our letter to parents</a>
          </div>
        </div>
        {/* Two prints and a note, laid on the desk */}
        <div className="ab-collage">
          <figure className="ab-print is-tall">
            <i className="ab-tape" aria-hidden="true" />
            <AboutPhoto name={page.sign.name} priority sizes="(min-width: 960px) 340px, 90vw" />
            <figcaption>{page.sign.caption}</figcaption>
          </figure>
          <figure className="ab-print is-small">
            <AboutPhoto name={page.photo.name} sizes="(min-width: 960px) 250px, 46vw" />
            <figcaption>{page.photo.caption}</figcaption>
          </figure>
          <div className="ab-note">
            <i className="ab-tape" aria-hidden="true" />
            <p>{page.note.text}</p>
            <p className="ab-note-sign">{page.note.sign}</p>
          </div>
        </div>
      </div>
      <ul className="ab-wrap ab-stamps" aria-label="Saraswati Tutorials in numbers">
        {NUMBERS.map((item, index) => (
          <li key={item.label} style={{ "--turn": TURNS[index % TURNS.length] }}>
            <b>{item.value}</b>
            <span>{item.label}</span>
          </li>
        ))}
      </ul>
    </header>
  );
}

function Letter() {
  const { letter } = page;
  return (
    <section id="letter" className="ab-letter-wrap" aria-labelledby="ab-letter-title">
      <div className="ab-wrap">
        <h2 id="ab-letter-title" className="ab-center">A letter to parents</h2>
        <div className="ab-letter-grid">
          <figure className="ab-tucked">
            <AboutPhoto name="about-family" sizes="(min-width: 960px) 300px, 70vw" />
          </figure>
          <article className="ab-letter">
            <div className="ab-letterhead">
              <img src="/logo.png" alt="" width="64" height="64" loading="lazy" />
              <div>
                <p className="ab-firm">Saraswati Tutorials</p>
                <p className="ab-motto">Beyond Tuition</p>
              </div>
              <p className="ab-address">Bangalore · Mumbai<br />{CONTACT.email}</p>
            </div>
            <p className="ab-greeting">{letter.greeting}</p>
            {letter.paragraphs.map((text) => <p key={text}>{text}</p>)}
            <p className="ab-signoff">{letter.signoff}</p>
            <p className="ab-sign">{letter.signature}</p>
            <p className="ab-place">{letter.place}</p>
          </article>
        </div>
      </div>
    </section>
  );
}

function Dictionary() {
  return (
    <section className="ab-dict-wrap" aria-labelledby="ab-dict-title">
      <div className="ab-wrap">
        <h2 id="ab-dict-title">Our name, looked up</h2>
        <p className="ab-sub">Three words explain most of what we do.</p>
        <div className="ab-dict">
          <p className="ab-guide" aria-hidden="true"><span>Saraswati</span><span>one-to-one</span></p>
          <dl>
            {page.words.map((entry) => (
              <div key={entry.word} className="ab-entry">
                <dt>
                  <dfn>{entry.word}</dfn> <span className="ab-say">/{entry.say}/</span> <i>{entry.kind}</i>
                </dt>
                {entry.senses.map((sense, index) => (
                  <dd key={sense}>{entry.senses.length > 1 && <b>{index + 1}</b>}{sense}</dd>
                ))}
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

// The round postmark, with the city's name around the edge
function Postmark({ id, city, code }) {
  return (
    <svg className="ab-postmark" viewBox="0 0 200 100" aria-hidden="true">
      <defs><path id={`${id}-ring`} d="M60 50m-34 0a34 34 0 1 1 68 0a34 34 0 1 1 -68 0" /></defs>
      <circle cx="60" cy="50" r="44" />
      <circle cx="60" cy="50" r="24" />
      <text><textPath href={`#${id}-ring`}>SARASWATI TUTORIALS · {city.toUpperCase()} ·</textPath></text>
      <text x="60" y="55" textAnchor="middle" className="ab-postmark-code">{code}</text>
      <path d="M112 30q11-8 22 0t22 0t22 0M112 50q11-8 22 0t22 0t22 0M112 70q11-8 22 0t22 0t22 0" />
    </svg>
  );
}

function Postcards() {
  return (
    <section className="ab-posts-wrap" aria-labelledby="ab-posts-title">
      <div className="ab-wrap">
        <h2 id="ab-posts-title">Where we teach</h2>
        <p className="ab-sub">Two cities, one way of working. Find your area on our map, then write to either city.</p>
        <AreaMap />
        <div className="ab-posts">
          {page.cities.map((city) => (
            <article key={city.id} className={`ab-post is-${city.id}`}>
              <figure>
                <AboutPhoto name={city.photo} sizes="(min-width: 1000px) 540px, 92vw" />
                <figcaption>{city.caption}</figcaption>
              </figure>
              <div className="ab-post-back">
                <div className="ab-post-message">
                  <h3>{city.name} <span lang={city.local.lang}>{city.local.text}</span></h3>
                  <p>{city.text}</p>
                  <p className="ab-post-links">
                    {city.links.map((link) => <TextLink key={link.label} link={link} className="ab-link" />)}
                  </p>
                </div>
                <div className="ab-post-address">
                  <div className="ab-post-stamp" aria-hidden="true">
                    <span><b>{city.code}</b><small lang={city.local.lang}>{city.local.text}</small></span>
                  </div>
                  <Postmark id={`ab-${city.id}`} city={city.id === "bangalore" ? "Bengaluru" : city.name} code={city.code} />
                  <p><small>Phone and WhatsApp</small><CallLink phone={city.phone} className="ab-link" /></p>
                  <p><small>Email</small><a href={`mailto:${city.email}`} className="ab-link">{city.email}</a></p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function VisitingCard() {
  const [turned, setTurned] = useState(false);
  return (
    <section className="ab-card-wrap" aria-labelledby="ab-card-title">
      <div className="ab-wrap ab-card-grid">
        <div>
          <h2 id="ab-card-title">The facts, on one card</h2>
          <p className="ab-sub">What parents ask us first. Our numbers are on the back of the card.</p>
          <dl className="ab-facts">
            <div><dt>Cities</dt><dd>{OFFER.cities.join(" and ")}</dd></div>
            <div><dt>Classes</dt><dd>{OFFER.classes}</dd></div>
            <div><dt>Boards</dt><dd>{OFFER.boards.join(", ")}</dd></div>
            <div><dt>Where</dt><dd>At your home or online, always one-to-one</dd></div>
            <div><dt>Schedule</dt><dd>{OFFER.schedules}</dd></div>
          </dl>
        </div>
        <div className="ab-vcard-stage">
          <div className={`ab-vcard${turned ? " is-turned" : ""}`}>
            <div className="ab-vcard-front">
              <img src="/logo.png" alt="" width="58" height="58" loading="lazy" />
              <div>
                <p className="ab-vcard-name">Saraswati Tutorials</p>
                <p className="ab-vcard-motto">Beyond Tuition</p>
              </div>
              <p className="ab-vcard-line">Home and online tuition<br />Bangalore · Mumbai</p>
            </div>
            {/* Tabbing to a link on the back turns the card over */}
            <div className="ab-vcard-back" onFocus={() => setTurned(true)}>
              <p className="ab-vcard-name">Call or WhatsApp</p>
              <p>{CONTACT.phones.map((phone, index) => <span key={phone.tel}>{index > 0 && " · "}<CallLink phone={phone} /></span>)}</p>
              <p className="ab-vcard-name">Email</p>
              <p><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></p>
              <p className="ab-vcard-name">Request a tutor</p>
              <p><Link to="/parent-enquiry">saraswatitutorial.com/parent-enquiry</Link></p>
            </div>
          </div>
          <button type="button" className="ab-turn" aria-pressed={turned} onClick={() => setTurned((value) => !value)}>
            {turned ? "Turn to the front" : "Turn the card over"}
          </button>
        </div>
      </div>
    </section>
  );
}

function Questions() {
  return (
    <section className="ab-faq" aria-labelledby="ab-faq-title">
      <div className="ab-wrap ab-narrow">
        <h2 id="ab-faq-title">Questions people ask about us</h2>
        <Faqs faqs={page.faqs} className="ab-faqs" linkClassName="ab-link" />
      </div>
    </section>
  );
}

function Envelopes() {
  return (
    <section className="ab-next" aria-labelledby="ab-next-title">
      <div className="ab-wrap">
        <h2 id="ab-next-title">Read on</h2>
        <ul>
          {otherPages(page.path).map((link) => (
            <li key={link.to}>
              <Link to={link.to} className="ab-envelope">
                <img src={link.photo} alt="" width="96" height="72" loading="lazy" />
                <span className="ab-envelope-to">Next, read</span>
                <strong>{link.title}</strong>
                <span>{link.text}</span>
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
    <section className="ab-close" aria-labelledby="ab-close-title">
      <div className="ab-wrap ab-narrow">
        <h2 id="ab-close-title">Write to us, or simply call</h2>
        <p>Tell us about your child, and we will send up to three tutor profiles to compare. The first demo class is free.</p>
        <div className="ab-actions">
          <BookLink className="ab-button" />
          <WhatsAppLink className="ab-plain" />
          <CallLink className="ab-plain" />
        </div>
      </div>
    </section>
  );
}

export default function AboutUsPage() {
  return (
    <AboutShell page={page} look="ab" type="AboutPage">
      <Hero />
      <Letter />
      <Dictionary />
      <Postcards />
      <VisitingCard />
      <Questions />
      <Envelopes />
      <Closing />
    </AboutShell>
  );
}
