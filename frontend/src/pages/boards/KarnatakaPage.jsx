import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import RichText from "../../components/seo/RichText";
import { Areas, BoardPhoto, BoardShell, BookLink, Subjects, WhatsAppLink, examDates, otherBoards } from "../../components/boards/shared";
import { BOARD_PAGES } from "../../seo/boards";
import hero from "../../assets/boards/board-karnataka-wide-1920.webp";
import heroSmall from "../../assets/boards/board-karnataka-wide-960.webp";
import "../../styles/boards/karnataka.css";

// Karnataka State Board: the signs of Bengaluru. A yellow station board in Kannada and English,
// a departure board for the Maths paper, signposts, and the classes as stops on a metro line.

const page = BOARD_PAGES["/karnataka-state-board-tuition-bangalore"];

const PAPERS = [
  { kannada: "ಕನ್ನಡ", name: "First language", often: "often Kannada", paper: 100, school: 25 },
  { kannada: "ಇಂಗ್ಲಿಷ್", name: "Second language", often: "often English", paper: 80, school: 20 },
  { kannada: "ಹಿಂದಿ", name: "Third language", often: "often Hindi", paper: 80, school: 20 },
  { kannada: "ಗಣಿತ", name: "Mathematics", paper: 80, school: 20 },
  { kannada: "ವಿಜ್ಞಾನ", name: "Science", paper: 80, school: 20 },
  { kannada: "ಸಮಾಜ ವಿಜ್ಞಾನ", name: "Social Science", paper: 80, school: 20 },
];
const TOTAL = PAPERS.reduce((sum, item) => sum + item.paper + item.school, 0);
const PASS = 206;

const Kannada = ({ children, className = "" }) => <span lang="kn" className={`ks-kn ${className}`}>{children}</span>;

function Hero() {
  return (
    <header className="ks-hero">
      <div className="ks-hero-photo"><img src={hero} srcSet={`${heroSmall} 960w, ${hero} 1920w`} sizes="(min-width: 900px) 100vw, 150vw" width="1920" height="1280" alt="The red State Central Library building in Cubbon Park, Bengaluru" fetchpriority="high" decoding="async" /></div>
      <div className="ks-wrap">
        <div className="ks-sign">
          <div className="ks-board">
            <Kannada>ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ ಮತ್ತು ಪಿಯುಸಿ ಮನೆ ಪಾಠ, ಬೆಂಗಳೂರು</Kannada>
            <h1><strong>SSLC and PUC</strong> home tuition in Bangalore</h1>
          </div>
          <div className="ks-plate">
            <p>{page.intro}</p>
            <div className="ks-actions">
              <BookLink className="ks-button" />
              <a href="#fees" className="ks-plain">Fees from {page.stages[0].home} a month</a>
            </div>
          </div>
          <i className="ks-post" aria-hidden="true" /><i className="ks-post is-right" aria-hidden="true" />
        </div>
      </div>
      <div className="ks-kerb" aria-hidden="true" />
    </header>
  );
}

function SslcMarks() {
  return (
    <section className="ks-marks">
      <div className="ks-wrap">
        <h2>Where the {TOTAL} marks of SSLC come from</h2>
        <p className="ks-lead">Six papers. The striped foot of each board is the part that comes from school, through tests and projects.</p>
        <ul>
          {PAPERS.map((item) => (
            <li key={item.name} style={{ flexGrow: item.paper + item.school, "--school": `${(item.school / (item.paper + item.school)) * 100}%` }}>
              <div>
                <Kannada>{item.kannada}</Kannada>
                <h3>{item.name}</h3>
                {item.often && <p>{item.often}</p>}
                <b>{item.paper + item.school}</b>
              </div>
              <p>{item.paper} paper + {item.school} school</p>
            </li>
          ))}
        </ul>
        <div className="ks-pass">
          <i style={{ width: `${(PASS / TOTAL) * 100}%` }} />
          <p style={{ left: `${(PASS / TOTAL) * 100}%` }}><b>{PASS} to pass</b> and at least 30% in each subject</p>
        </div>
      </div>
    </section>
  );
}

function DepartureBoard({ paper }) {
  return (
    <section className="ks-platform">
      <div className="ks-wrap">
        <h2>{paper.title}</h2>
        <p className="ks-lead">{paper.lead}</p>
        <div className="ks-led">
          <div className="ks-led-head"><Kannada>ಗಣಿತ</Kannada><p>{paper.subject}, {paper.klass}</p><p>{paper.time}</p><p>{paper.marks} marks</p></div>
          <table>
            <thead><tr><th scope="col">Part</th><th scope="col">Questions</th><th scope="col">Marks</th><th scope="col">Announcement from the tutor</th></tr></thead>
            <tbody>
              {paper.sections.map((section) => (
                <tr key={section.name}><th scope="row">{section.name}</th><td>{section.what}</td><td>{section.sum}</td><td>{section.note}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="ks-under-led">
          <ul>{paper.instructions.map((text) => <li key={text}>{text}</li>)}</ul>
          <p>{paper.after} Source: <a href={paper.source.href} target="_blank" rel="noopener noreferrer" className="ks-link">{paper.source.label}</a>.</p>
        </div>
      </div>
    </section>
  );
}

// A round post with thick metal signs turned in different directions. They swing open when the
// post scrolls into view, sway in the wind and lean a little with the mouse. Without script they stand still.
function Signposts() {
  const ref = useRef(null);
  useEffect(() => {
    const section = ref.current;
    const list = section?.querySelector("ol");
    if (!list || typeof window.IntersectionObserver !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    // Fold the signs away if the post is still below the screen; they swing open when it comes into view.
    // They also sway in the wind, but only while the post is on screen.
    if (section.getBoundingClientRect().top > window.innerHeight * 0.85) section.classList.add("is-waiting");
    else section.classList.add("is-open");
    section.classList.add("is-live");
    const watch = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) section.classList.add("is-open");
      section.classList.toggle("is-moving", entry.isIntersecting);
    }, { rootMargin: "0px 0px -18% 0px" });
    watch.observe(list);

    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return () => watch.disconnect();
    let frame = 0;
    let x = 0;
    const lean = () => {
      frame = 0;
      const box = list.getBoundingClientRect();
      const side = Math.max(-1, Math.min(1, (x - (box.left + box.width / 2)) / (box.width / 2)));
      list.style.setProperty("--ks-lean", `${(-side * 5).toFixed(2)}deg`);
    };
    const move = (event) => {
      x = event.clientX;
      if (!frame) frame = window.requestAnimationFrame(lean);
    };
    const leave = () => {
      window.cancelAnimationFrame(frame);
      frame = 0;
      list.style.setProperty("--ks-lean", "0deg");
    };
    section.addEventListener("pointermove", move);
    section.addEventListener("pointerleave", leave);
    return () => {
      watch.disconnect();
      window.cancelAnimationFrame(frame);
      section.removeEventListener("pointermove", move);
      section.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <section ref={ref} className="ks-posts">
      <div className="ks-wrap">
        <h2>The board points one way. The tutor takes your child there.</h2>
        <ol>
          {page.pairs.map(([ask, answer], index) => (
            <li key={ask} style={{ "--i": index }}>
              <h3>{ask}</h3>
              <p><b>The tutor</b> {answer.charAt(0).toLowerCase() + answer.slice(1)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// Four stops. The purple line runs to SSLC, where you change for the green line to PUC.
function MetroLine() {
  return (
    <section id="fees" className="ks-metro">
      <div className="ks-wrap">
        <h2>State Board tuition by class, with fees</h2>
        <p className="ks-lead">The lowest monthly fee for one student. Your own fee depends on the plan, 3 or 5 days a week, and 1, 1.5 or 2 hours a class. Every fee is in the <Link to="/#plans" className="ks-link">Plans section</Link>.</p>
        <div className="ks-map">
          <svg viewBox="0 0 1180 620" aria-hidden="true">
            <path d="M6 40H230L340 150H520L630 260H850" className="is-purple" />
            <path d="M665 260H850L960 370H1174" className="is-green" />
            <path d="M6 22V58M1174 352V388" className="is-end" />
            <circle cx="60" cy="40" r="15" /><circle cx="370" cy="150" r="15" /><circle cx="665" cy="260" r="24" className="is-change" /><circle cx="1000" cy="370" r="15" />
          </svg>
          <ol>
            {page.stages.map((item, index) => (
              <li key={item.name} className={index === 2 ? "is-change" : index === 3 ? "is-green" : ""}>
                <h3>{item.name}</h3>
                {index === 2 && <p className="ks-change">Change here for PUC</p>}
                <p>{item.text}</p>
                <dl>
                  <div><dt>At home</dt><dd>from <b>{item.home}</b></dd></div>
                  <div><dt>Online</dt><dd>from <b>{item.online}</b></dd></div>
                </dl>
              </li>
            ))}
          </ol>
          <p className="ks-legend"><span><i />SSLC line, Classes 1 to 10</span><span className="is-green"><i />PUC line, 1st and 2nd PUC</span></p>
        </div>
      </div>
    </section>
  );
}

export default function KarnatakaPage() {
  const { about } = page;
  return (
    <BoardShell page={page} look="ks">
      <Hero />

      <section className="ks-about">
        <div className="ks-wrap">
          <div>
            <h2>{about.title}</h2>
            {about.text.map((text) => <p key={text}>{text}</p>)}
          </div>
          <figure>
            <BoardPhoto name={about.photo.name} sizes="(min-width: 900px) 520px, 92vw" />
            <figcaption>{about.photo.caption}</figcaption>
          </figure>
        </div>
      </section>

      <SslcMarks />
      <DepartureBoard paper={page.paper} />
      <Signposts />
      <MetroLine />

      <section className="ks-dates">
        <div className="ks-wrap">
          <div>
            <h2>Subjects and exam dates</h2>
            <p><Subjects page={page} linkClassName="ks-link" /></p>
            <p>Tell us on <WhatsAppLink className="ks-link" /> which subjects need help, or <Link to="/exam-preparation" className="ks-link">plan the days up to the exam</Link>.</p>
          </div>
          <dl>
            {examDates(page).map((row) => <div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}
          </dl>
        </div>
      </section>

      <section className="ks-ask">
        <div className="ks-wrap">
          <h2>May I help you?</h2>
          <div>
            {page.faqs.map((faq, index) => (
              <details key={faq.q} open={index === 0}>
                <summary><b aria-hidden="true">{index + 1}</b><h3>{faq.q}</h3></summary>
                <p><RichText text={faq.a} linkClassName="ks-link" /></p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="ks-next">
        <div className="ks-wrap">
          <Kannada>ಮುಂದಿನ ನಿಲ್ದಾಣ: ಡೆಮೊ ತರಗತಿ</Kannada>
          <h2>Next stop, a demo class</h2>
          <p>To find a State Board tutor, tell us the class, subjects and your area. We send up to three tutor profiles, and your child takes a demo class before you confirm.</p>
          <BookLink className="ks-button" />
          <nav aria-label="Other boards">
            <p>Change here for</p>
            <ul>{otherBoards(page.id).map((board) => <li key={board.id}><Link to={board.to}>{board.title}</Link></li>)}</ul>
          </nav>
          <Areas className="ks-areas" linkClassName="ks-link" />
        </div>
      </section>
    </BoardShell>
  );
}
