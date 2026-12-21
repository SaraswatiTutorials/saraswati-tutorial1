// The areas, with our 3D model of Bangalore as the view. The live model is on /areas-we-serve.
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { POSTERS } from "../areas/photos";
import { AREAS, MORE_AREAS } from "../../seo/home";

export default function City() {
  const [day, evening] = POSTERS;
  return (
    <section id="areas" className="hm-city" data-own-colors aria-labelledby="hm-city-title">
      <div className="hm-wrap">
        <div className="hm-view">
          <img src={day.wide} alt={day.alt} width="1600" height="900" loading="lazy" className="is-day" />
          <img src={evening.wide} alt="" width="1600" height="900" loading="lazy" className="is-evening" />
        </div>
        <div className="hm-city-words">
          <h2 id="hm-city-title">Home tuition across Bangalore</h2>
          <p>We match tutors by the distance to your home. If nobody is close enough, your child can learn online, one-to-one.</p>
          <ul>{AREAS.map((area) => <li key={area.name}><Link to={area.to}>{area.name}</Link></li>)}</ul>
          <p className="hm-more">Also {MORE_AREAS.slice(0, -1).join(", ")} and {MORE_AREAS.at(-1)}.</p>
          <Link to="/areas-we-serve" className="hm-button is-white">Walk through the 3D city <ArrowRight aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
  );
}
