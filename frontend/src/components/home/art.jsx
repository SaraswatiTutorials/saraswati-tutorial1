// The drawings on the home page: what stands around a front door, and the three keys.

// A school bag, left by the door after school
export function SchoolBag() {
  return (
    <svg className="hm-bag" viewBox="0 0 80 98" aria-hidden="true">
      <ellipse cx="40" cy="92" rx="33" ry="4.5" className="hm-bag-shade" />
      <path d="M29 16Q29 4 40 4Q51 4 51 16" className="hm-bag-handle" />
      <rect x="9" y="13" width="62" height="78" rx="17" className="hm-bag-body" />
      <path d="M9 33Q9 13 29 13H51Q71 13 71 33V38H9Z" className="hm-bag-flap" />
      <path d="M13 38H67" className="hm-bag-zip" />
      <rect x="19" y="52" width="42" height="31" rx="9" className="hm-bag-pocket" />
      <path d="M24 60H56" className="hm-bag-zip" />
      <rect x="50" y="58" width="5" height="10" rx="2" className="hm-bag-pull" />
    </svg>
  );
}

// A fountain pen, left on the visitors' register
export function Pen() {
  return (
    <svg className="hm-pen" viewBox="0 0 160 20" aria-hidden="true">
      <path d="M20 4L5 10L20 16Z" className="hm-pen-cone" />
      <path d="M8 8.4L0 10L8 11.6Z" className="hm-pen-tip" />
      <rect x="19" y="3" width="118" height="14" rx="7" className="hm-pen-body" />
      <rect x="90" y="3" width="6" height="14" className="hm-pen-gold" />
      <rect x="132" y="3" width="14" height="14" rx="7" className="hm-pen-end" />
      <rect x="102" y="0" width="36" height="4.5" rx="2.2" className="hm-pen-gold" />
      <rect x="25" y="5.5" width="60" height="2.4" rx="1.2" className="hm-pen-shine" />
    </svg>
  );
}

// The tutor's slippers: they are outside once the door has opened
export function Chappals() {
  return (
    <svg className="hm-chappals" viewBox="0 0 96 60">
      {[0, 46].map((x) => (
        <g key={x} transform={`translate(${x} 0) rotate(${x ? 5 : -5} 22 30)`}>
          <path d="M12 8C13 0 31 0 32 8C34 22 30 30 31 44C32 58 12 58 13 44C14 30 10 22 12 8Z" className="hm-sole" />
          <path d="M22 11L10 27M22 11L34 27" className="hm-strap" />
        </g>
      ))}
    </svg>
  );
}

// A money plant in a clay pot
const STEMS = [[-34, -58, -28], [-16, -84, -12], [6, -96, 4], [24, -76, 18], [38, -50, 34], [-46, -30, -60], [46, -24, 62]];
export function Plant() {
  return (
    <svg className="hm-plant" viewBox="-64 -116 128 180" aria-hidden="true">
      {STEMS.map(([x, y, turn], n) => (
        <g key={x}>
          <path d={`M0 6Q${x * 0.3} ${y * 0.5} ${x} ${y}`} className="hm-stem" />
          <path d="M0 14C-20 4 -18 -14 0 -18C18 -14 20 4 0 14Z" transform={`translate(${x} ${y}) rotate(${turn + 180})`} className={n % 2 ? "hm-green-b" : "hm-green-a"} />
        </g>
      ))}
      <path d="M-34 4H34L26 58Q25 62 20 62H-20Q-25 62 -26 58Z" className="hm-pot" />
      <path d="M-38 0H38V13H-38Z" className="hm-rim" />
    </svg>
  );
}

// A key on its hook. metal: steel, brass or black.
const HEADS = {
  steel: <path fillRule="evenodd" d="M40 4a26 26 0 1 1 0 52a26 26 0 1 1 0-52Zm0 13a13 13 0 1 0 0 26a13 13 0 1 0 0-26Z" />,
  brass: <path fillRule="evenodd" d="M40 2c13 0 18 10 15 18c10-2 18 5 18 15s-9 17-19 14l-4 7H30l-4-7C16 52 7 45 7 35s8-17 18-15C22 12 27 2 40 2Zm0 9a7 7 0 1 0 0 14a7 7 0 1 0 0-14ZM24 29a6 6 0 1 0 0 12a6 6 0 1 0 0-12Zm32 0a6 6 0 1 0 0 12a6 6 0 1 0 0-12Z" />,
  black: <path fillRule="evenodd" d="M40 1L71 19V43L40 60L9 43V19ZM40 14L21 25V38L40 48L59 38V25Z" />,
};
const TEETH = { steel: "M46 122h14v9H46zM46 138h10v8H46z", brass: "M46 116h18v8H46zM46 128h12v7H46zM46 140h18v8H46z", black: "M46 112h20v7H46zM46 123h14v7H46zM46 134h20v7H46zM46 145h12v6H46z" };
export function Key({ metal }) {
  return (
    <svg className={`hm-key is-${metal}`} viewBox="0 0 80 160" aria-hidden="true">
      <g>
        {HEADS[metal]}
        <path d="M34 54h12v101q-6 5-12 0Z" />
        <path d="M29 58h22v6H29zM31 68h18v4H31z" />
        <path d={TEETH[metal]} />
      </g>
    </svg>
  );
}
