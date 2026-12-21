// The drawings on the home page: what stands around an Indian front door, and the three keys.

// A toran: mango leaves and marigolds on a string, hung over the door
const LEAVES = Array.from({ length: 17 }, (_, n) => 14 + n * 24.5);
export function Toran() {
  return (
    <svg className="hm-toran" viewBox="0 0 420 84" aria-hidden="true">
      <path d="M0 9Q210 17 420 9" className="hm-string" />
      {LEAVES.map((x, n) => {
        const top = 9 + Math.sin((n / 16) * Math.PI) * 4;
        const long = n % 2 ? 44 : 58;
        return (
          <g key={x} transform={`translate(${x} ${top})`}>
            <path d={`M0 0C-9 ${long * 0.34} -8 ${long * 0.7} 0 ${long}C8 ${long * 0.7} 9 ${long * 0.34} 0 0Z`} className={n % 2 ? "hm-leaf-b" : "hm-leaf-a"} />
            <path d={`M0 4V${long - 7}`} className="hm-vein" />
          </g>
        );
      })}
      {LEAVES.map((x, n) => (
        <g key={x} transform={`translate(${x + (n < 16 ? 12.2 : 0)} ${10 + Math.sin((n / 16) * Math.PI) * 4})`} className={n % 2 ? "hm-gold" : "hm-orange"}>
          {n < 16 && <><circle r="10.5" /><circle r="8" className="hm-petals" /><circle r="4.4" className="hm-heart" /></>}
        </g>
      ))}
    </svg>
  );
}

// A kolam: the white rice-flour drawing on the floor, made fresh every morning
const around = (points, radius) => Array.from({ length: points + 1 }, (_, n) => {
  const angle = (n / points) * Math.PI * 2;
  const r = radius(angle);
  return `${n ? "L" : "M"}${(Math.cos(angle) * r).toFixed(1)} ${(Math.sin(angle) * r).toFixed(1)}`;
}).join("");
const PETALS = around(240, (a) => 46 + 22 * Math.cos(8 * a));
const LOOPS = around(320, (a) => 78 + 12 * Math.cos(16 * a));
const STAR = around(240, (a) => 46 - 22 * Math.cos(8 * a));
export function Kolam() {
  return (
    <svg className="hm-kolam" viewBox="-100 -100 200 200">
      <path d={LOOPS} pathLength="1" />
      <path d={PETALS} pathLength="1" />
      <path d={STAR} pathLength="1" />
      {Array.from({ length: 16 }, (_, n) => <circle key={n} cx={Math.cos((n / 16) * Math.PI * 2) * 96} cy={Math.sin((n / 16) * Math.PI * 2) * 96} r="2.6" />)}
      <circle r="9" /><circle r="17" className="is-ring" />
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
