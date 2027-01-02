import { Link } from "react-router-dom";
import { AboutPhoto, AboutShell, BookLink, CallLink, Faqs, RichText, WhatsAppLink, otherPages } from "../../components/about/shared";
import { ABOUT_PAGES } from "../../seo/about";
import { PLANS } from "../../data/plansConfig";
import "../../styles/about/tailor.css";

// Our Approach: a tailor's workshop, because good tuition is made to measure. An order slip
// for what we ask, a measuring tape for the steps, fabric swatches for the three plans and a
// garment tag for the checks on every tutor.

const page = ABOUT_PAGES["/our-approach"];

// The plans as cloth, the lightest first. The lines are the ones in the Plans section.
const SWATCHES = ["foundation", "advance", "elite"].map((id) => PLANS.find((plan) => plan.id === id));
const SWATCH_NOTES = { foundation: "For Class 6 and above" };

// A strip of tailor's tape: a number every 10 cm
function Tape({ className = "" }) {
  return (
    <div className={`ta-tape ${className}`} aria-hidden="true">
      {Array.from({ length: 24 }, (_, index) => <span key={index}>{index * 10}</span>)}
    </div>
  );
}

// A tick in red thread
const Tick = () => (
  <svg className="ta-tick" viewBox="0 0 32 32" aria-hidden="true"><path d="M5 17c3 2.5 5.5 5 7.5 9C16 16 21 9.5 28 5" /></svg>
);

function Hero() {
  return (
    <header className="ta-hero">
      <div className="ta-wrap ta-hero-grid">
        <div>
          <p className="ta-label">Our approach</p>
          <h1><span>{page.h1[0]}</span> {page.h1[1]}</h1>
          <p className="ta-lead">{page.intro}</p>
          <div className="ta-actions">
            <BookLink className="ta-button" />
            <a href="#measure" className="ta-plain">See what we measure</a>
          </div>
        </div>
        <figure className="ta-cutout">
          <AboutPhoto name={page.photo.name} priority sizes="(min-width: 960px) 420px, 80vw" />
          <figcaption>{page.photo.caption}</figcaption>
          <Tape className="is-draped" />
        </figure>
      </div>
      <Tape className="is-band" />
    </header>
  );
}

function OrderSlip() {
  return (
    <section id="measure" className="ta-measure" aria-labelledby="ta-measure-title">
      <div className="ta-wrap ta-measure-grid">
        <div>
          <h2 id="ta-measure-title">First, we take your child's measure</h2>
          <p className="ta-sub">The same subject, taught to two different children, is two different jobs. So before we suggest anyone, we ask. Here is the order slip, filled in as an example.</p>
          <p className="ta-sub">Yours goes on the <Link to="/parent-enquiry" className="ta-link">parent enquiry form</Link>, or tell us by phone or on WhatsApp.</p>
        </div>
        <div className="ta-slip">
          <p className="ta-slip-head"><b>Saraswati Tutorials</b><span>Order slip</span></p>
          <table>
            <caption className="sr-only">What we ask about your child, with an example answer</caption>
            <thead>
              <tr><th scope="col">Measure</th><th scope="col">What we ask</th><th scope="col">Example</th></tr>
            </thead>
            <tbody>
              {page.slip.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}{row.optional && <small>optional</small>}</th>
                  <td>{row.asks}</td>
                  <td className="ta-hand">{row.example}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function Steps() {
  return (
    <section className="ta-steps" aria-labelledby="ta-steps-title">
      <div className="ta-wrap">
        <h2 id="ta-steps-title">From the first measure to the last alteration</h2>
        <p className="ta-sub">Seven steps, in the order they happen.</p>
        <ol className="ta-line">
          {page.steps.map((step, index) => (
            <li key={step.mark}>
              <p className="ta-mark"><b>{String(index + 1).padStart(2, "0")}</b> {step.mark}</p>
              <h3>{step.title}</h3>
              <p><RichText text={step.text} linkClassName="ta-link" /></p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Swatches() {
  return (
    <section className="ta-cloth" aria-labelledby="ta-cloth-title">
      <div className="ta-wrap">
        <h2 id="ta-cloth-title">Choose the cloth: three plans</h2>
        <p className="ta-sub">The plans differ in the tutor's experience, how close the tutor lives, tests, doubt support and how fast a tutor is replaced. Every line below is from our Plans section.</p>
        <ul className="ta-swatches">
          {SWATCHES.map((plan) => (
            <li key={plan.id} className={`ta-swatch is-${plan.id}`}>
              <div className="ta-swatch-cloth" aria-hidden="true" />
              <div className="ta-swatch-label">
                <h3>{plan.title}</h3>
                {SWATCH_NOTES[plan.id] && <p className="ta-swatch-note">{SWATCH_NOTES[plan.id]}</p>}
                <ul>{plan.cardBenefits.map((line) => <li key={line}>{line}</li>)}</ul>
              </div>
            </li>
          ))}
        </ul>
        <p className="ta-after"><Link to="/#plans" className="ta-link">See the monthly fee for your child's class</Link></p>
      </div>
    </section>
  );
}

function TutorTag() {
  return (
    <section className="ta-checks" aria-labelledby="ta-checks-title">
      <div className="ta-wrap ta-checks-grid">
        <figure className="ta-checks-photo">
          <AboutPhoto name="approach-tutor" sizes="(min-width: 960px) 360px, 80vw" />
        </figure>
        <div>
          <h2 id="ta-checks-title">Checked before they reach your door</h2>
          <p className="ta-sub">A tailor checks the stitching before a garment leaves the shop. Every tutor goes through these checks before teaching a single class.</p>
          <div className="ta-tag">
            <p className="ta-tag-head">Checked by Saraswati Tutorials</p>
            <ol>
              {page.checks.map((text) => (
                <li key={text}><Tick /><span><RichText text={text} linkClassName="ta-link" /></span></li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

function HomeOrOnline() {
  const { online } = page;
  return (
    <section className="ta-online" aria-labelledby="ta-online-title">
      <div className="ta-wrap ta-online-grid">
        <div>
          <h2 id="ta-online-title">{online.title}</h2>
          {online.text.map((text) => <p key={text} className="ta-sub">{text}</p>)}
          <p className="ta-after"><Link to={online.link.to} className="ta-link">{online.link.label}</Link></p>
        </div>
        <figure className="ta-online-photo">
          <AboutPhoto name={online.photo.name} sizes="(min-width: 960px) 540px, 92vw" />
        </figure>
      </div>
    </section>
  );
}

function Never() {
  return (
    <section className="ta-never" aria-labelledby="ta-never-title">
      <div className="ta-wrap">
        <h2 id="ta-never-title">Three things we don't do</h2>
        <ol>
          {page.never.map((item) => (
            <li key={item.title}>
              <h3>{item.title}</h3>
              <p><RichText text={item.text} linkClassName="ta-link" /></p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Questions() {
  return (
    <section className="ta-faq" aria-labelledby="ta-faq-title">
      <div className="ta-wrap ta-narrow">
        <h2 id="ta-faq-title">Questions about how we work</h2>
        <Faqs faqs={page.faqs} className="ta-faqs" linkClassName="ta-link" />
      </div>
    </section>
  );
}

// The other pages, as woven labels
function Labels() {
  return (
    <section className="ta-next" aria-labelledby="ta-next-title">
      <div className="ta-wrap">
        <h2 id="ta-next-title">Read on</h2>
        <ul>
          {otherPages(page.path).map((link) => (
            <li key={link.to}>
              <Link to={link.to} className="ta-woven">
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
    <section className="ta-close" aria-labelledby="ta-close-title">
      <div className="ta-wrap ta-narrow">
        <h2 id="ta-close-title">Ready for the first measure?</h2>
        <p>It takes a few minutes. We send up to three tutor profiles, and the first demo class is free.</p>
        <div className="ta-actions">
          <BookLink className="ta-button" />
          <WhatsAppLink className="ta-plain" />
          <CallLink className="ta-plain" />
        </div>
      </div>
      <Tape className="is-band is-end" />
    </section>
  );
}

export default function OurApproachPage() {
  return (
    <AboutShell page={page} look="ta">
      <Hero />
      <OrderSlip />
      <Steps />
      <Swatches />
      <TutorTag />
      <HomeOrOnline />
      <Never />
      <Questions />
      <Labels />
      <Closing />
    </AboutShell>
  );
}
