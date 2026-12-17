import { memo, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { usePicker } from "../ui/usePicker";
import { MAP_CITIES, RING_KM, VIEW, areasNear, formatKm, kmBetween, nearestAreas, whatsappAbout } from "./serviceAreas";
import { trackEvent } from "../../utils/analytics";

// The map of the areas we serve, on About Saraswati Tutorials: a folded paper map for each
// city with a pin for every area. Choosing a pin draws an 8 km circle around it and lists
// the areas inside. "Find me" works out the nearest area from the visitor's location, in the
// browser: the location is never sent anywhere or saved.

const MUMBAI_SITE = "https://mumbai.saraswatitutorial.com/";
const kindOf = (area) => (area.busy ? "busy" : area.also ? "also" : "main");
// The area on this map nearest to a place
const nearestOn = (city, at) => city.areas.map((area) => ({ area, km: kmBetween(at, area.at) })).sort((a, b) => a.km - b.km)[0];

// The drawing under the pins. It never changes, so it is drawn once.
const MapArt = memo(function MapArt({ city }) {
  const { draw } = city;
  const id = `ab-map-${city.id}`;
  return (
    <svg className="ab-map-art" viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} aria-hidden="true" focusable="false">
      <defs>
        <pattern id={`${id}-waves`} width="36" height="16" patternUnits="userSpaceOnUse">
          <path className="ab-wave" d="M3 10q7.5-5 15 0t15 0" />
        </pattern>
        <pattern id={`${id}-trees`} width="10" height="10" patternUnits="userSpaceOnUse">
          <circle className="ab-tree" cx="2.5" cy="2.5" r="1.2" />
          <circle className="ab-tree" cx="7.5" cy="7.5" r="1.2" />
        </pattern>
      </defs>
      {draw.coast ? (
        <>
          <rect className="ab-sea" width={VIEW.width} height={VIEW.height} />
          <rect width={VIEW.width} height={VIEW.height} fill={`url(#${id}-waves)`} />
          {/* Two thin water lines along the shore: wide lines, each covered by a narrower one */}
          <path className="ab-shore is-line is-far" d={draw.coast} />
          <path className="ab-shore is-water is-far" d={draw.coast} />
          <path className="ab-shore is-line" d={draw.coast} />
          <path className="ab-shore is-water" d={draw.coast} />
          <path className="ab-land" d={draw.coast} />
        </>
      ) : (
        <rect className="ab-land" width={VIEW.width} height={VIEW.height} />
      )}
      {draw.parks.map((park) => (
        <g key={park.name}>
          <path className="ab-park" d={park.d} />
          <path d={park.d} fill={`url(#${id}-trees)`} />
        </g>
      ))}
      {draw.lakes.map((lake) => <path key={lake.name} className="ab-lake" d={lake.d} />)}
      {draw.roads.map((road) => <path key={road.name} className="ab-road-edge" d={road.d} />)}
      {draw.ringRoad && <path className="ab-ringroad-edge" d={draw.ringRoad} />}
      {draw.roads.map((road) => <path key={road.name} className="ab-road" d={road.d} />)}
      {draw.ringRoad && <path id={`${id}-ring-road`} className="ab-ringroad" d={draw.ringRoad} />}
      {draw.ringRoad && (
        <text className="ab-map-note is-road" dy="-6">
          <textPath href={`#${id}-ring-road`} startOffset="9%">{city.ringRoad.name.toUpperCase()}</textPath>
        </text>
      )}
      {draw.bridges.map((bridge) => (
        <g key={bridge.name}>
          <path className="ab-bridge-edge" d={bridge.d} />
          <path className="ab-bridge" d={bridge.d} />
        </g>
      ))}
      {draw.rails.map((rail) => (
        <g key={rail.name}>
          <path className="ab-rail-edge" d={rail.d} />
          <path className="ab-rail" d={rail.d} />
        </g>
      ))}
      <Landmark city={city} />
      {draw.notes.map((note) => (
        <text
          key={note.text}
          className={`ab-map-note${note.sea ? " is-sea" : ""}${note.park ? " is-park" : ""}${note.minor ? " is-minor" : ""}`}
          transform={`translate(${note.xy[0].toFixed(1)} ${note.xy[1].toFixed(1)}) rotate(${note.turn || 0})`}
          textAnchor={note.anchor || "middle"}
        >
          {note.text}
        </text>
      ))}
      <g className="ab-compass" transform={`translate(${VIEW.width - 46} 50)`}>
        <circle r="22" />
        <circle r="17" className="is-thin" />
        <path d="M0-30L5.5-5.5L0 0z" className="is-dark" />
        <path d="M0-30L-5.5-5.5L0 0z" />
        <path d="M0 30L5.5 5.5L0 0zM0 30L-5.5 5.5L0 0zM30 0L5.5-5.5L0 0zM30 0L5.5 5.5L0 0zM-30 0L-5.5-5.5L0 0zM-30 0L-5.5 5.5L0 0z" />
        <text y="-35" textAnchor="middle">N</text>
      </g>
    </svg>
  );
});

// A small drawing of the city's best-known building, as on the postcards below
function Landmark({ city }) {
  const { landmark } = city.draw;
  const [x, y] = landmark.xy;
  const shape = city.id === "mumbai"
    ? "M-10 5V-7h20V5h-5.5v-5.5a4.5 4.5 0 0 0-9 0V5zM-10-7v-4h4v4M6-7v-4h4v4M-2-7v-3h4v3"
    : "M-13 5V-1h26V5zM-5-1v-6h10v6M-5-7a5 5 0 0 1 10 0M0-12v-3";
  return (
    <g className="ab-landmark" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <path d={shape} />
      <text className="ab-map-note" x={landmark.place === "r" ? 16 : 0} y={landmark.place === "r" ? 4 : -19} textAnchor={landmark.place === "r" ? "start" : "middle"}>
        {landmark.name}
      </text>
    </g>
  );
}

// The 8 km circle around the chosen place, with a dotted path from "you" to the nearest area
function Ring({ city, at, label, from }) {
  const [cx, cy] = city.xy(at);
  const r = city.ringPx;
  // Put "8 km" on the part of the circle that is inside the map and furthest from any pin,
  // the landmark or a note
  const spots = [-45, -135, 45, 135, -90, 90, 0, 180]
    .map((angle) => [cx + Math.cos((angle * Math.PI) / 180) * r, cy + Math.sin((angle * Math.PI) / 180) * r])
    .filter(([x, y]) => x > 40 && x < VIEW.width - 40 && y > 30 && y < VIEW.height - 20);
  const taken = [...city.areas.map((area) => area.xy), city.draw.landmark.xy, ...city.draw.notes.map((note) => note.xy)];
  const room = ([x, y]) => Math.min(...taken.map(([ax, ay]) => Math.hypot(ax - x, (ay - y) * 1.6)));
  const [tx, ty] = spots.length ? spots.reduce((best, spot) => (room(spot) > room(best) ? spot : best)) : [cx, cy - r];
  let route = null;
  if (from) {
    const [fx, fy] = city.xy(from);
    const [mx, my] = [(cx + fx) / 2 - (fy - cy) * 0.18, (cy + fy) / 2 + (fx - cx) * 0.18];
    route = `M${cx.toFixed(1)},${cy.toFixed(1)}Q${mx.toFixed(1)},${my.toFixed(1)} ${fx.toFixed(1)},${fy.toFixed(1)}`;
  }
  return (
    <svg className="ab-map-live" viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} aria-hidden="true" focusable="false">
      <g key={label} className="ab-ring">
        <circle cx={cx.toFixed(1)} cy={cy.toFixed(1)} r={r.toFixed(1)} />
        <text x={tx.toFixed(1)} y={ty.toFixed(1)} textAnchor="middle" dy="5">{RING_KM} km</text>
      </g>
      {route && <path key={`${label}-route`} className="ab-route" d={route} />}
    </svg>
  );
}

function NearList({ items, onPick }) {
  return (
    <ul className="ab-mc-near">
      {items.map(({ area, km }) => (
        <li key={area.id}>
          <button type="button" onClick={() => onPick(area.id)}>{area.name}</button>
          <span>{formatKm(km)} km</span>
        </li>
      ))}
    </ul>
  );
}

function AskLink({ city, place, children }) {
  return (
    <a href={whatsappAbout(city, place)} target="_blank" rel="noopener noreferrer" className="ab-link" onClick={() => trackEvent("whatsapp_click")}>
      {children}
    </a>
  );
}

// The index card next to the map: what is chosen, and every area as a button
function MapCard({ city, chosen, me, onPick }) {
  let body;
  if (chosen === "me" && me) {
    const nearest = nearestOn(city, me.at);
    const near = areasNear(city, me.at);
    body = (
      <>
        <p className="ab-mc-kicker">You are here</p>
        <h3>{formatKm(nearest.km)} km from {nearest.area.name}</h3>
        <p className="ab-mc-text">
          {near.length > 1
            ? `The nearest area on our map. These ${near.length} are within ${RING_KM} km of you:`
            : near.length === 1
              ? `The nearest area on our map, and the only one within ${RING_KM} km of you.`
              : `The nearest area on our map, though more than ${RING_KM} km away. We match tutors by the distance to your home, so ask us.`}
        </p>
        {near.length > 1 && <NearList items={near} onPick={onPick} />}
        <p className="ab-mc-links">
          <AskLink city={city} place={nearest.area.name}>Ask for a tutor near {nearest.area.name}</AskLink>
        </p>
        <p className="ab-mc-small">Your location stays in your browser. We don't receive or save it.</p>
      </>
    );
  } else if (chosen) {
    const area = city.areas.find((item) => item.id === chosen);
    const near = areasNear(city, area.at, area.id);
    body = (
      <>
        <p className="ab-mc-kicker">{city.mapName}{area.busy && " · one of our busiest areas"}</p>
        <h3>{area.name}</h3>
        <p className="ab-mc-text">
          {near.length
            ? `${near.length} more ${near.length === 1 ? "area" : "areas"} on our map ${near.length === 1 ? "is" : "are"} within ${RING_KM} km, as the crow flies:`
            : `No other area on our map is within ${RING_KM} km. We match tutors by the distance to your home, so ask us.`}
        </p>
        {near.length > 0 && <NearList items={near} onPick={onPick} />}
        <p className="ab-mc-links">
          {area.to && <Link to={area.to} className="ab-link">Home tuition in {area.name}</Link>}
          {city.id === "mumbai" && <a href={MUMBAI_SITE} className="ab-link">Our Mumbai site</a>}
          <AskLink city={city} place={area.name}>Ask about {area.name} on WhatsApp</AskLink>
        </p>
      </>
    );
  } else {
    body = (
      <>
        <p className="ab-mc-kicker">{city.mapName} · {city.areas.length} areas on the map</p>
        <h3>Pick an area</h3>
        <p className="ab-mc-text">
          Tap a pin, or a name below, to draw an {RING_KM} km circle around it. On our Advance plan, we look for a tutor within 5 to 8 km of your home.
        </p>
      </>
    );
  }
  const groups = city.id === "bangalore"
    ? [
        ["Our busiest areas", city.areas.filter((area) => area.busy)],
        ["Areas with their own page", city.areas.filter((area) => !area.busy && !area.also)],
        ["We also teach in", city.areas.filter((area) => area.also)],
      ]
    : [["Areas on the map", city.areas]];
  return (
    <div className="ab-map-card">
      <i className="ab-tape" aria-hidden="true" />
      <div className="ab-mc-body" aria-live="polite">{body}</div>
      <div className="ab-mc-index">
        {groups.map(([title, areas]) => (
          <div key={title}>
            <h4>{title}</h4>
            <ul>
              {areas.map((area) => (
                <li key={area.id}>
                  <button type="button" className="ab-chip" aria-pressed={chosen === area.id} onClick={() => onPick(chosen === area.id ? null : area.id)}>
                    {area.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <p className="ab-mc-small">
          Not on the map? Ask anyway. We match tutors by the distance to your home, and if no tutor can reach you, we teach one-to-one online.
        </p>
      </div>
    </div>
  );
}

function CityMap({ city, me, onOther }) {
  const [chosen, setChosen] = useState(null);
  const meShown = Boolean(me && city.shows(me.at));
  useEffect(() => {
    if (meShown) setChosen("me");
  }, [me, meShown]);

  const area = chosen && chosen !== "me" ? city.areas.find((item) => item.id === chosen) : null;
  const focusAt = chosen === "me" && meShown ? me.at : area?.at;
  const nearestToMe = chosen === "me" && meShown ? nearestOn(city, me.at).area : null;
  const near = focusAt ? new Set(areasNear(city, focusAt, area?.id).map((item) => item.area.id)) : null;
  const { other } = city;

  return (
    <div className="ab-map-body">
      <div className="ab-map-sheet">
        <div className="ab-map-head">
          <p className="ab-map-title">{city.mapName} <span lang={city.local.lang}>{city.local.text}</span></p>
          <p className="ab-map-sub"><span>Saraswati Tutorials<br /></span>Areas we serve</p>
        </div>
        <div className={`ab-map-frame${focusAt ? " has-focus" : ""}`}>
          <MapArt city={city} />
          {focusAt && <Ring city={city} at={focusAt} label={chosen} from={nearestToMe?.at} />}
          <div className="ab-map-pins">
            {city.areas.map((item) => {
              const state = item.id === chosen ? " is-on" : near?.has(item.id) ? " is-near" : "";
              return (
                // The names in the card are the buttons for keyboards and screen readers;
                // the pins are the same buttons, for pointing at.
                <button
                  key={item.id}
                  type="button"
                  tabIndex={-1}
                  aria-hidden="true"
                  className={`ab-pin is-${kindOf(item)} is-${item.place}${state}`}
                  style={item.pos}
                  onClick={() => setChosen(item.id === chosen ? null : item.id)}
                >
                  <i />
                  <span>{item.name}</span>
                </button>
              );
            })}
            {meShown && (
              <span className="ab-me" style={city.percent(city.xy(me.at))}>
                <i />
                <b>You</b>
              </span>
            )}
            <p className={`ab-scale${city.scaleAt ? ` is-${city.scaleAt}` : ""}`} aria-hidden="true">
              <span style={{ width: `${((5 * city.kmPx) / VIEW.width) * 100}%` }} />
              <small>5 km</small>
            </p>
            <button type="button" className={`ab-map-other is-${other.corner}`} onClick={onOther} aria-label={`Show the ${other.name} map, ${formatKm(other.km)} km away`}>
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" style={{ transform: `rotate(${other.turn.toFixed(0)}deg)` }}>
                <path d="M12 21V4M5 10l7-7 7 7" />
              </svg>
              <span>{other.name}<small>{formatKm(other.km)} km</small></span>
            </button>
          </div>
        </div>
        <ul className={`ab-map-key is-${city.id}`} aria-label="Map key">
          {city.id === "bangalore" ? (
            <>
              <li><i className="is-busy" />Busiest areas</li>
              <li><i className="is-main" />Area pages</li>
              <li><i className="is-also" />We also teach here</li>
            </>
          ) : (
            <>
              <li><i className="is-main" />Areas we serve</li>
              <li><i className="is-rail" />Local train lines</li>
            </>
          )}
          <li><i className="is-ring" />{RING_KM} km circle</li>
        </ul>
      </div>
      <MapCard city={city} chosen={chosen === "me" && !meShown ? null : chosen} me={me} onPick={setChosen} />
    </div>
  );
}

export default function AreaMap() {
  const { list, tab, panel, pick } = usePicker(MAP_CITIES.length);
  const [me, setMe] = useState(null);
  const [status, setStatus] = useState("idle");

  const findMe = () => {
    if (!("geolocation" in navigator)) {
      setStatus("failed");
      return;
    }
    setStatus("finding");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const at = [position.coords.latitude, position.coords.longitude];
        // The nearest area in each city, nearest first
        const all = nearestAreas(at);
        setMe({ at, all });
        setStatus("found");
        pick(MAP_CITIES.indexOf(all[0].city));
      },
      (error) => setStatus(error.code === 1 ? "denied" : "failed"),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 0 },
    );
  };

  let note = null;
  if (status === "denied") note = "Your browser didn't share your location. You can allow it in the browser's settings, or pick your area on the map.";
  if (status === "failed") note = "We couldn't find your location. Pick your area on the map instead.";
  if (status === "found" && me) {
    const { city, area, km } = me.all[0];
    if (city.shows(me.at)) {
      note = `Found you on the ${city.mapName} map, ${formatKm(km)} km from ${area.name}.`;
    } else if (km <= 60) {
      note = `You're ${formatKm(km)} km from ${area.name}, the nearest area on our ${city.mapName} map. We match tutors by the distance to your home, so ask us. If no tutor can reach you, we teach one-to-one online.`;
    } else {
      const [first, second] = me.all;
      note = (
        <>
          You're about {formatKm(first.cityKm)} km from {first.city.name} and {formatKm(second.cityKm)} km from {second.city.name}. Too far for a home tutor, but our{" "}
          <Link to="/online-tuition-bangalore" className="ab-link">one-to-one online classes</Link> reach you anywhere.
        </>
      );
    }
  }

  return (
    <div className="ab-map">
      <div className="ab-map-bar">
        <div className="ab-map-tabs" {...list} aria-label="City">
          {MAP_CITIES.map((city, index) => (
            <button key={city.id} {...tab(index)} className={`ab-map-tab is-${city.id}`}>
              <b>{city.code}</b>
              <span>{city.mapName}<small>{city.areas.length} areas</small></span>
            </button>
          ))}
        </div>
        <div className="ab-locate">
          <button type="button" className="ab-turn" onClick={findMe} disabled={status === "finding"}>
            {status === "finding" ? "Finding you…" : me ? "Find me again" : "Find me on the map"}
          </button>
          <p>Your location stays in your browser.</p>
        </div>
      </div>
      <p className="ab-map-status" role="status">{note}</p>
      {MAP_CITIES.map((city, index) => (
        <div key={city.id} {...panel(index)}>
          <CityMap city={city} me={me} onOther={() => pick(index === 0 ? 1 : 0)} />
        </div>
      ))}
    </div>
  );
}
