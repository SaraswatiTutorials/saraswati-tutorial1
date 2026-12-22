// The lobby: a card for every subject, and the IN / OUT name board with the six boards.
import { Link } from "react-router-dom";
import { ArrowRight, Atom, Briefcase, Calculator, Dna, FlaskConical, Globe, IndianRupee, Microscope, TrendingUp } from "lucide-react";
import { BOARD_LINKS } from "../boards/links";
import { SUBJECTS } from "../../seo/home";

// Each subject's picture. The languages show their own first letter.
const PICTURES = {
  Maths: Calculator,
  Physics: Atom,
  Chemistry: FlaskConical,
  Biology: Dna,
  English: { letter: "Aa", lang: "en" },
  Science: Microscope,
  "Social Science": Globe,
  Hindi: { letter: "\u0905", lang: "hi" },
  Kannada: { letter: "\u0C85", lang: "kn" },
  Accounts: IndianRupee,
  Economics: TrendingUp,
  "Business Studies": Briefcase,
};
// Seven colours in turn, so no two cards side by side or one above the other share one
const COLOURS = ["blue", "violet", "teal", "green", "amber", "orange", "rose"];

export function Subjects() {
  return (
    <section id="subjects" className="hm-subjects" data-own-colors aria-labelledby="hm-subjects-title">
      <div className="hm-wrap">
        <header>
          <h2 id="hm-subjects-title">A tutor for every subject</h2>
          <p>Home and online tuition in Bangalore for school and college subjects. Tap a subject to see what we teach.</p>
        </header>
        <ul className="hm-sub-grid">
          {SUBJECTS.map((subject, n) => {
            const Picture = PICTURES[subject.name] || Calculator;
            return (
              <li key={subject.name}>
                <Link to={subject.to} className={`hm-sub is-${COLOURS[n % COLOURS.length]}`}>
                  <span className="hm-sub-icon" aria-hidden="true">{Picture.letter ? <b lang={Picture.lang}>{Picture.letter}</b> : <Picture />}</span>
                  <span className="hm-sub-words">
                    <strong>{subject.name}</strong>
                    <small>{subject.text}</small>
                  </span>
                  <ArrowRight className="hm-sub-go" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="hm-links"><Link to="/tuition-services">All subjects and classes <ArrowRight aria-hidden="true" /></Link></p>
      </div>
    </section>
  );
}

export function NameBoard() {
  return (
    <section id="boards" className="hm-boards" data-own-colors aria-labelledby="hm-boards-title">
      <div className="hm-wrap">
        <div className="hm-boards-words">
          <h2 id="hm-boards-title">All six boards are in</h2>
          <p>Your child&apos;s tutor teaches from the same books and the same paper pattern as the school. Tap a board to see its subjects, marks and fees.</p>
          <p className="hm-links"><Link to="/boards">Compare the six boards <ArrowRight aria-hidden="true" /></Link></p>
        </div>
        <ul className="hm-names">
          {BOARD_LINKS.map((board) => (
            <li key={board.id}>
              <Link to={board.to}>
                <span><strong>{board.title}</strong><small>{board.text}</small></span>
                <i className="hm-in" aria-hidden="true"><b>IN</b></i>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
