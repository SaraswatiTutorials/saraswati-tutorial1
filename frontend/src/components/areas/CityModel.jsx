// The 3D model at the top of /areas-we-serve: Bangalore and Mumbai, built as a model you can
// turn. The page shows a still photo of the model first; the drawing code (scene.js, with its
// 3D library) is loaded after that, and if the browser can't draw in 3D the photo stays and
// the list of areas beside it still works. "Find me" keeps the visitor's location in the browser.
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, LocateFixed, Minus, Moon, Pause, Play, Plus, RotateCcw, RotateCw, Sun } from "lucide-react";
import WhatsAppIcon from "../WhatsAppIcon";
import { MAP_CITIES, RING_KM, areasNear, formatKm, kmBetween, nearestAreas, whatsappAbout } from "../about/serviceAreas";
import { SEO_PAGES } from "../../seo/content";
import { trackEvent } from "../../utils/analytics";
import { LOCAL_NAMES } from "./names";
import { POSTERS } from "./photos";

const MUMBAI_SITE = "https://mumbai.saraswatitutorial.com/";
const TOUR_SECONDS = 5.5;
const SIDES = ["east", "west", "north", "south"];
const kindOf = (area) => (area.busy ? "busy" : area.also ? "also" : "main");
const localitiesOf = (area) => area.to && SEO_PAGES[area.to]?.glance.find((fact) => fact.label === "Localities")?.value;
const isDark = () => document.documentElement.classList.contains("dark");

function NearList({ items, onPick }) {
  return (
    <ul className="nc-near">
      {items.map(({ area, km }) => (
        <li key={area.id}><button type="button" onClick={() => onPick(area.id)}>{area.name}</button><span>{formatKm(km)} km</span></li>
      ))}
    </ul>
  );
}

function Ask({ city, place }) {
  return (
    <a className="nc-button" href={whatsappAbout(city, place)} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent("whatsapp_click")}>
      <WhatsAppIcon /> Ask for a tutor in {place}
    </a>
  );
}

// The card beside the model: every area as a button, or the chosen one
function Card({ city, chosen, me, finding, note, onPick, onFind }) {
  const area = city.areas.find((item) => item.id === chosen);
  if (chosen === "me" && me) {
    const [nearest] = city.areas.map((item) => ({ area: item, km: kmBetween(me, item.at) })).sort((a, b) => a.km - b.km);
    const near = areasNear(city, me);
    return (
      <div className="nc-card" aria-live="polite">
        <button type="button" className="nc-back" onClick={() => onPick(null)}><ArrowLeft aria-hidden="true" /> All areas</button>
        <h2>You are {formatKm(nearest.km)} km from {nearest.area.name}</h2>
        <p>{near.length ? `These areas are within ${RING_KM} km of you:` : `No area on the model is within ${RING_KM} km of you. We match tutors by the distance to your home, so ask us.`}</p>
        <NearList items={near} onPick={onPick} />
        <Ask city={city} place={nearest.area.name} />
        <p className="nc-small">Your location stays in your browser. We don't receive or save it.</p>
      </div>
    );
  }
  if (area) {
    const near = areasNear(city, area.at, area.id);
    const localities = localitiesOf(area);
    return (
      <div className="nc-card" aria-live="polite">
        <button type="button" className="nc-back" onClick={() => onPick(null)}><ArrowLeft aria-hidden="true" /> All areas</button>
        <div className={`nc-board is-${kindOf(area)}`}>
          <span lang={city.local.lang}>{LOCAL_NAMES[area.name]}</span>
          <h2>{area.name}</h2>
        </div>
        {area.busy && <p className="nc-busy">One of our busiest areas</p>}
        {localities && <p><b>Around here:</b> {localities}</p>}
        <p>{near.length ? `Tutors can also come from ${near.length === 1 ? "this area" : `these ${near.length} areas`} within ${RING_KM} km:` : `No other area on the model is within ${RING_KM} km. We match tutors by the distance to your home, so ask us.`}</p>
        <NearList items={near} onPick={onPick} />
        <Ask city={city} place={area.name} />
        {area.to && <Link className="nc-link" to={area.to}>Home tuition in {area.name}</Link>}
        {city.id === "mumbai" && <a className="nc-link" href={MUMBAI_SITE}>Our Mumbai site</a>}
      </div>
    );
  }
  // Bangalore is listed by the part of the city, busiest areas first in each part
  const bySide = city.areas.some((item) => item.side);
  const rank = { busy: 0, main: 1, also: 2 };
  const groups = bySide
    ? SIDES.map((side) => [`${side[0].toUpperCase()}${side.slice(1)} ${city.name}`, city.areas.filter((item) => item.side === side).sort((a, b) => rank[kindOf(a)] - rank[kindOf(b)]), side])
    : [[`Areas in ${city.name}`, city.areas, null]];
  return (
    <div className="nc-card" aria-live="polite">
      <h2>Where do you live?</h2>
      <p>Tap a sign on the model, or a name here.</p>
      <button type="button" className="nc-button is-plain" onClick={onFind} disabled={finding}><LocateFixed aria-hidden="true" /> {finding ? "Finding you…" : "Find my nearest area"}</button>
      {note && <p className="nc-note" role="status">{note}</p>}
      {groups.filter(([, items]) => items.length).map(([title, items, side]) => (
        <div key={title} className="nc-group">
          <h3>{side && <span className="nc-dir-mark" aria-hidden="true">{side[0].toUpperCase()}</span>}{title}</h3>
          <ul>
            {items.map((item) => (
              <li key={item.id}><button type="button" className={`nc-chip is-${kindOf(item)}`} onClick={() => onPick(item.id)}>{item.name}</button></li>
            ))}
          </ul>
        </div>
      ))}
      {bySide && (
        <ul className="nc-key">
          <li><i className="is-busy" aria-hidden="true" />Our busiest areas</li>
          <li><i className="is-main" aria-hidden="true" />With their own page</li>
          <li><i className="is-also" aria-hidden="true" />We teach here too</li>
        </ul>
      )}
    </div>
  );
}

// children: the heading. show: { id } of an area to open, set by the buttons further down the page
export default function CityModel({ children, show }) {
  const [cityIndex, setCityIndex] = useState(0);
  const [chosen, setChosen] = useState(null);
  const [evening, setEvening] = useState(null); // null until the browser tells day from dark mode
  const [touring, setTouring] = useState(false);
  const [state, setState] = useState("photo");
  const [me, setMe] = useState(null);
  const [finding, setFinding] = useState(false);
  const [note, setNote] = useState(null);
  const city = MAP_CITIES[cityIndex];

  const stage = useRef(null);
  const canvas = useRef(null);
  const head = useRef(null);
  const card = useRef(null);
  const tools = useRef(null);
  const scene = useRef(null);
  const signs = useRef(new Map());
  const shownCity = useRef(0);

  const pick = useCallback((id) => { setTouring(false); setChosen(id); }, []);

  // The evening look follows the site's dark mode until the visitor changes it
  useEffect(() => {
    const follow = () => setEvening(isDark());
    follow();
    const watcher = new MutationObserver(follow);
    watcher.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => watcher.disconnect();
  }, []);

  // Load the 3D model once the page is calm
  useEffect(() => {
    let gone = false;
    let seen = null;
    const start = async () => {
      try {
        const [{ createScene }] = await Promise.all([
          import("./scene"),
          document.fonts?.load("700 74px 'Anek Kannada Variable'", "BENGALURU ಬೆಂಗಳೂರು").catch(() => {}),
        ]);
        if (gone) return;
        scene.current = createScene({
          canvas: canvas.current,
          city: MAP_CITIES[shownCity.current],
          evening: isDark(),
          calm: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          onPick: pick,
          onTouch: () => setTouring(false),
          labelOf: (id) => signs.current.get(id),
          keepClear: () => [...head.current.children, card.current, tools.current],
          // Space taken by the card on the right and the heading above, or by the buttons below
          offset: () => (window.innerWidth >= 1000 ? [card.current.offsetWidth - 10, 96] : [0, window.innerWidth < 640 ? -116 : -60]),
        });
        setState("live");
        seen = new IntersectionObserver(([entry]) => scene.current?.run(entry.isIntersecting && !document.hidden));
        seen.observe(stage.current);
      } catch (error) {
        console.warn("The 3D model could not start, showing its photo instead.", error?.message);
        if (!gone) setState("failed");
      }
    };
    const idle = window.requestIdleCallback ? window.requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 400);
    return () => {
      gone = true;
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle); else clearTimeout(idle);
      seen?.disconnect();
      scene.current?.dispose();
      scene.current = null;
    };
  }, [pick]);

  useEffect(() => { scene.current?.setEvening(Boolean(evening)); }, [evening, state]);

  useEffect(() => {
    if (!scene.current) { shownCity.current = cityIndex; return; }
    if (shownCity.current !== cityIndex) {
      shownCity.current = cityIndex;
      scene.current.setCity(MAP_CITIES[cityIndex]);
      scene.current.measure();
    }
    const at = chosen === "me" ? me : city.areas.find((item) => item.id === chosen)?.at;
    scene.current.select(at ? { id: chosen, at, km: RING_KM, near: areasNear(city, at, chosen).map((item) => item.area) } : null);
  }, [cityIndex, city, chosen, me, state]);

  useEffect(() => {
    if (!touring) return undefined;
    const stops = city.areas.filter((area) => !area.also);
    const timer = setInterval(() => setChosen((now) => stops[(stops.findIndex((area) => area.id === now) + 1) % stops.length].id), TOUR_SECONDS * 1000);
    return () => clearInterval(timer);
  }, [touring, city]);

  useEffect(() => {
    if (!show) return;
    setTouring(false);
    setCityIndex(0);
    setChosen(show.id);
    stage.current.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }, [show]);

  const changeCity = (index) => { if (index === cityIndex) return; pick(null); setNote(null); setCityIndex(index); };
  const startTour = () => {
    if (touring) { setTouring(false); return; }
    setChosen(city.areas.find((area) => !area.also).id);
    setTouring(true);
  };

  const find = () => {
    if (!("geolocation" in navigator)) { setNote("Your browser can't share a location. Pick your area from the list."); return; }
    setFinding(true);
    setNote(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const at = [coords.latitude, coords.longitude];
        const [nearest] = nearestAreas(at);
        setFinding(false);
        if (nearest.city.shows(at)) {
          setMe(at);
          setCityIndex(MAP_CITIES.indexOf(nearest.city));
          pick("me");
        } else if (nearest.km <= 60) setNote(`You're ${formatKm(nearest.km)} km from ${nearest.area.name}, the nearest area on the model. We match tutors by the distance to your home, so ask us.`);
        else setNote(`You're about ${formatKm(nearest.cityKm)} km from ${nearest.city.name}. That's too far for a home tutor, but our one-to-one online classes reach you anywhere.`);
      },
      (error) => {
        setFinding(false);
        setNote(error.code === 1 ? "Your browser didn't share your location. You can allow it in the browser's settings, or pick your area from the list." : "We couldn't find your location. Pick your area from the list.");
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 0 },
    );
  };

  const live = state === "live";
  return (
    <div ref={stage} className={`nc-stage${evening === null ? "" : evening ? " is-evening" : " is-day"}${live ? " is-live" : ""}`} id="model">
      <div ref={head} className="nc-head">
        {children}
        <p>This is {city.name}, as a model.{state === "failed" ? "" : " Drag to turn it."}</p>
        <div className="nc-cities" role="group" aria-label="City">
          {MAP_CITIES.map((item, index) => (
            <button key={item.id} type="button" aria-pressed={index === cityIndex} onClick={() => changeCity(index)}>{item.name}</button>
          ))}
        </div>
      </div>

      <div className="nc-view">
        {(cityIndex === 0 || live) && (
          <div className="nc-photo">
            {POSTERS.map((photo) => (
              <picture key={photo.when} className={`for-${photo.when}`}>
                <source media="(min-width: 1000px)" srcSet={photo.wide} />
                <img src={photo.tall} alt={photo.alt} width="780" height="980" loading="lazy" decoding="async" />
              </picture>
            ))}
          </div>
        )}
        <canvas ref={canvas} role="img" aria-label={`3D model of ${city.name} with a sign for each of the ${city.areas.length} areas we serve. The same areas are in the list next to it.`} />
        {/* The names in the card are the buttons for keyboards and screen readers; the signs
            are the same buttons, for pointing at. */}
        <div className="nc-signs" aria-hidden="true" key={city.id}>
          {/* N, E, S and W first, so the area signs sit on top of them */}
          {SIDES.map((side) => (
            <b key={side} className="nc-dir" data-show="no" ref={(node) => { if (node) signs.current.set(`dir-${side}`, node); else signs.current.delete(`dir-${side}`); }}>{side[0].toUpperCase()}</b>
          ))}
          {city.areas.map((area) => (
            <button
              key={area.id}
              type="button"
              tabIndex={-1}
              data-show="no"
              ref={(node) => { if (node) signs.current.set(area.id, node); else signs.current.delete(area.id); }}
              className={`nc-sign is-${kindOf(area)}${area.id === chosen ? " is-on" : ""}`}
              onClick={() => pick(area.id === chosen ? null : area.id)}
            >
              {!area.also && <span lang={city.local.lang}>{LOCAL_NAMES[area.name]}</span>}
              <b>{area.name}</b>
            </button>
          ))}
          {chosen === "me" && <b className="nc-me" ref={(node) => { if (node) signs.current.set("me", node); else signs.current.delete("me"); }}>You</b>}
        </div>
        <div ref={tools} className="nc-tools">
          <div className="nc-switch" role="group" aria-label="Time of day">
            <button type="button" aria-pressed={!evening} onClick={() => setEvening(false)}><Sun aria-hidden="true" /> Day</button>
            <button type="button" aria-pressed={evening} onClick={() => setEvening(true)}><Moon aria-hidden="true" /> Evening</button>
          </div>
          {live && (
            <>
              <button type="button" className="nc-tour" onClick={startTour}>{touring ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />} {touring ? "Stop" : "Take the tour"}</button>
              <div className="nc-turns" role="group" aria-label="Move the model">
                <button type="button" aria-label="Turn left" onClick={() => scene.current?.turn(-0.7)}><RotateCw aria-hidden="true" /></button>
                <button type="button" aria-label="Turn right" onClick={() => scene.current?.turn(0.7)}><RotateCcw aria-hidden="true" /></button>
                <button type="button" aria-label="Closer" onClick={() => scene.current?.zoom(0.72)}><Plus aria-hidden="true" /></button>
                <button type="button" aria-label="Further away" onClick={() => scene.current?.zoom(1.38)}><Minus aria-hidden="true" /></button>
              </div>
            </>
          )}
          {state === "failed" && <p className="nc-failed">Your browser can't draw the model in 3D{cityIndex === 0 ? ", so this is a photo of it" : ""}. The list of areas still works.</p>}
        </div>
      </div>

      <div ref={card} className="nc-side">
        <Card city={city} chosen={chosen} me={me} finding={finding} note={note} onPick={pick} onFind={find} />
      </div>
    </div>
  );
}
