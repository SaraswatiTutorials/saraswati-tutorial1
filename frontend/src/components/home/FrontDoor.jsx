// The home page opens at a front door. The visitor says which tutor they need, the brass plate
// shows it, and the bell opens the door on a lesson at home, with the fee and the next step.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import CountUp from "../CountUp";
import { AREAS, ANY_AREA, CLASSES, DEGREE, NUMBERS, classLabel, subjectsFor } from "../../seo/home";
import { feeFrom, rupees } from "../../seo/fees";
import { trackEvent } from "../../utils/analytics";
import { carryToForm } from "./carry";
import { Chappals, Plant, SchoolBag } from "./art";
import lesson from "../../assets/home/lesson-960.webp";
import lessonSmall from "../../assets/home/lesson-560.webp";

const inIndia = (n) => n.toLocaleString("en-IN");
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Ding, dong. Only after the visitor presses the bell.
function chime() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  const audio = new Context();
  [[659.25, 0], [523.25, 0.44]].forEach(([pitch, after]) => {
    [[1, 0.1], [2, 0.03]].forEach(([times, loud]) => {
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      const at = audio.currentTime + after;
      tone.frequency.value = pitch * times;
      volume.gain.setValueAtTime(0.0001, at);
      volume.gain.exponentialRampToValueAtTime(loud, at + 0.012);
      volume.gain.exponentialRampToValueAtTime(0.0001, at + 1.1);
      tone.connect(volume).connect(audio.destination);
      tone.start(at);
      tone.stop(at + 1.15);
    });
  });
  setTimeout(() => audio.close(), 2200);
}

function Pick({ label, value, onChange, children }) {
  return (
    <span className="hm-pick">
      <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>{children}</select>
    </span>
  );
}

function Leaf({ side }) {
  return (
    <div className={`hm-leaf is-${side}`}>
      <i /><i /><i />
      <b />
    </div>
  );
}

export default function FrontDoor({ want, change }) {
  // ajar: light and a glimpse of the lesson. shut: for the moment after the bell. open.
  const [door, setDoor] = useState("ajar");
  const timer = useRef(null);
  const scene = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const klass = classLabel(want.klass);
  const subject = want.subject.startsWith("all") || want.subject.startsWith("my") ? "" : want.subject;

  const ring = (event) => {
    event.preventDefault();
    chime();
    clearTimeout(timer.current);
    setDoor(still() ? "open" : "shut");
    timer.current = setTimeout(() => setDoor("open"), still() ? 0 : 620);
    // On a phone the door is below the words
    const box = scene.current.getBoundingClientRect();
    if (box.top > window.innerHeight * 0.45 || box.top < 90) {
      window.scrollTo({ top: window.scrollY + box.top - 130, behavior: still() ? "auto" : "smooth" });
    }
  };

  return (
    <section id="home" className="hm-hero" data-own-colors>
      <div className="hm-wall">
        <div className="hm-wrap hm-entry">
          <div className="hm-words">
            <h1>Home tuition in Bangalore, right at your door</h1>
            <p className="hm-lead">One tutor for one child, at home or online. Classes 1 to 12 and degree courses, for CBSE, ICSE, IGCSE, IB, State Board and NIOS.</p>

            <form className="hm-ask" onSubmit={ring}>
              <p>
                <span>We need a tutor for</span>{" "}
                <Pick label="Class" value={want.klass} onChange={(value) => change({ klass: value })}>
                  {CLASSES.map((value) => <option key={value} value={value}>{value === DEGREE ? "a degree" : `Class ${value}`}</option>)}
                </Pick>{" "}
                <Pick label="Subject" value={want.subject} onChange={(value) => change({ subject: value })}>
                  {subjectsFor(want.klass).map((name) => <option key={name}>{name}</option>)}
                </Pick>{" "}
                <span>in</span>{" "}
                <Pick label="Area" value={want.area} onChange={(value) => change({ area: value })}>
                  {AREAS.map((area) => <option key={area.name}>{area.name}</option>)}
                  <option value={ANY_AREA}>another area</option>
                </Pick>
              </p>
              <div className="hm-actions">
                <button type="submit" className="hm-button is-bell"><BellMark /> Ring the bell</button>
                <Link to="/parent-enquiry" className="hm-button is-white" onClick={() => { carryToForm(want); trackEvent("book_demo"); }}>Book a free demo</Link>
              </div>
            </form>
            <p className="hm-already">Already learning with us? <Link id="parents-dashboard-btn" to="/parent-dashboard">Open the Parents Dashboard</Link></p>
          </div>

          <div className={`hm-scene is-${door}`} ref={scene}>
            <div className="hm-frame">
              <div className="hm-fanlight" aria-hidden="true"><i /><i /><i /><i /><i /></div>
              <div className="hm-way">
                <img src={lesson} srcSet={`${lessonSmall} 560w, ${lesson} 960w`} sizes="(min-width: 1000px) 470px, 60vw" width="960" height="960" alt="A home tutor and a student working through a maths book at the study table" />
                <Leaf side="left" />
                <Leaf side="right" />
              </div>
              <div className="hm-note" role="status">
                {door === "open" && (
                  <>
                    <p className="hm-note-for">{klass} {subject} in {want.area}</p>
                    <p><b>From {rupees(feeFrom(want.klass))} a month</b> at home, {rupees(feeFrom(want.klass, "CBSE", true))} online</p>
                    <div className="hm-note-go">
                      <Link to="/parent-enquiry" className="hm-button is-blue" onClick={() => { carryToForm({ ...want, picked: true }); trackEvent("book_demo"); }}>Book a free demo <ArrowRight aria-hidden="true" /></Link>
                      <a href="#plans">See plans</a>
                    </div>
                  </>
                )}
              </div>
              <div className="hm-threshold" aria-hidden="true">
                <span className="hm-mat">Welcome</span>
                <Chappals />
                <SchoolBag />
              </div>
            </div>
            <div className="hm-side">
              <i className="hm-lamp" aria-hidden="true" />
              <p className="hm-plate" aria-hidden="true">
                <b>{klass}</b>
                <span>{subject || "All subjects"}</span>
                <small>{want.area}</small>
              </p>
              <button type="button" className="hm-bell" onClick={ring} aria-label="Ring the doorbell"><BellMark /><i /></button>
              <Plant />
            </div>
          </div>
        </div>
      </div>

      <div className="hm-floor">
        <dl className="hm-wrap">
          {NUMBERS.map((item) => (
            <div key={item.text}>
              <dt>{item.text}</dt>
              <dd>{item.count > 100 ? <CountUp end={item.count} duration={2600} format={inIndia} /> : item.count}{item.after}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function BellMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="hm-bellmark">
      <path d="M12 3a6 6 0 0 0-6 6v4.6L4.4 17h15.2L18 13.6V9a6 6 0 0 0-6-6Z" />
      <path d="M9.6 18.8a2.5 2.5 0 0 0 4.8 0Z" />
    </svg>
  );
}
