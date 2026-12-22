// How it works, as the visitors' register at the apartment gate: who comes, and for what.
import { Link } from "react-router-dom";
import { ArrowRight, GraduationCap, UserRound, Users } from "lucide-react";
import { GATE_RULES, VISITS } from "../../seo/home";
import { Pen } from "./art";

// Who signs the register: a colour and a small picture for each
const WHO = { You: ["is-you", UserRound], "Our team": ["is-team", Users], "The tutor": ["is-tutor", GraduationCap] };

export default function Gate() {
  return (
    <section id="how-it-works" className="hm-gate" data-own-colors aria-labelledby="hm-gate-title">
      <div className="hm-wrap">
        <div className="hm-gate-words">
          <h2 id="hm-gate-title">How a tutor reaches your door</h2>
          <p>Like any good building, we check who comes in, and we write it down.</p>
          <div className="hm-rule">
            <h3>Verified tutors only</h3>
            <ul>{GATE_RULES.map((rule) => <li key={rule}>{rule}</li>)}</ul>
          </div>
          <p className="hm-links">
            <Link to="/how-it-works">Every step in detail <ArrowRight aria-hidden="true" /></Link>
            <Link to="/why-choose-us">Why choose us <ArrowRight aria-hidden="true" /></Link>
          </p>
        </div>
        <div className="hm-book">
          <div className="hm-book-cover" aria-hidden="true"><p className="hm-book-title">Visitors&apos; Register</p></div>
          <div className="hm-book-page">
            <p className="hm-book-head" aria-hidden="true"><span>No.</span><span>Visitor</span><span>Purpose of visit</span></p>
            <ol>
              {VISITS.map((visit, n) => {
                const [tone, Picture] = WHO[visit.who] || WHO.You;
                return (
                  <li key={visit.what} className={tone}>
                    <span className="hm-no" aria-hidden="true">{n + 1}</span>
                    <b><Picture aria-hidden="true" />{visit.who}</b>
                    <p>{visit.what}{visit.stamp && <em>{visit.stamp}</em>}</p>
                  </li>
                );
              })}
            </ol>
          </div>
          <i className="hm-book-ribbon" aria-hidden="true" />
          <Pen />
        </div>
      </div>
    </section>
  );
}
