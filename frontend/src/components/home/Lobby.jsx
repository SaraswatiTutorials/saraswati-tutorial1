// The lobby: a card for every subject, and the IN / OUT name board with the six boards.
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { BOARD_LINKS } from "../boards/links";
import { SUBJECTS } from "../../seo/home";
import SubjectArt from "./SubjectArt";

// "Social Science" is .is-social-science, which sets the colours of its card
const slug = (name) => name.toLowerCase().replace(/ /g, "-");

export function Subjects() {
  return (
    <section id="subjects" className="hm-subjects" data-own-colors aria-labelledby="hm-subjects-title">
      <div className="hm-wrap">
        <header>
          <h2 id="hm-subjects-title">A tutor for every subject</h2>
          <p>Home and online tuition in Bangalore for school and college subjects. Tap a subject to see what we teach.</p>
        </header>
        <ul className="hm-sub-grid">
          {SUBJECTS.map((subject, n) => (
            <li key={subject.name} style={{ "--i": n }}>
              <Link to={subject.to} className={`hm-sub is-${slug(subject.name)}`}>
                <SubjectArt name={subject.name} />
                <span className="hm-sub-words">
                  <strong>{subject.name}</strong>
                  <small>{subject.text}</small>
                </span>
                <span className="hm-sub-go" aria-hidden="true"><ArrowRight /></span>
              </Link>
            </li>
          ))}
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
