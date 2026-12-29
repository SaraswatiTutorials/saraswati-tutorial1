// The Saraswati Tutorials group picture, in a teak frame on the wall just inside the front door.
import { Link } from "react-router-dom";
import { trackEvent } from "../../utils/analytics";
import group from "../../assets/home/group-1672.webp";
import groupSmall from "../../assets/home/group-800.webp";

export default function GroupPhoto() {
  return (
    <section className="hm-group" data-own-colors aria-labelledby="hm-group-title">
      <div className="hm-wrap">
        <div className="hm-group-words">
          <h2 id="hm-group-title">Learning feels better with the right tutor</h2>
          <Link to="/parent-enquiry" className="hm-button is-blue" onClick={() => trackEvent("book_demo")}>Book a free demo</Link>
        </div>
        <div className="hm-group-frame">
          <img src={group} srcSet={`${groupSmall} 800w, ${group} 1672w`} sizes="(min-width: 1000px) 760px, calc(100vw - 60px)" width="1672" height="941" alt="Smiling students and three teachers outside a school building, holding a banner that says Saraswati Tutorial" loading="lazy" decoding="async" />
        </div>
      </div>
    </section>
  );
}
