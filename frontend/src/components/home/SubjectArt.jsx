// A small drawing for each subject card on the home page, 240 by 140. Colours come from the
// card: --hi (bright), --lt (pale) and currentColor (the text). Classes that move, in home.css:
// .sa-draw draws itself, and the others move while the card is pointed at.
const LINE = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };
const SCRIPT = { textAnchor: "middle", fontWeight: 700 };

function Maths() {
  return (
    <>
      <path d="M0 20H240M0 50H240M0 80H240M0 110H240M30 0V140M60 0V140M90 0V140M120 0V140M150 0V140M180 0V140M210 0V140" stroke="currentColor" strokeWidth="1" opacity=".17" />
      <path d="M12 110H228M60 132V10" stroke="currentColor" strokeWidth="2.5" {...LINE} opacity=".75" />
      <path className="sa-draw" pathLength="1" d="M72 14Q130 206 188 14" stroke="var(--hi)" strokeWidth="6" {...LINE} />
      <g className="sa-pop"><circle cx="130" cy="110" r="9" fill="currentColor" /><circle cx="130" cy="110" r="4" fill="var(--card)" /></g>
      <text x="198" y="48" fontSize="21" fontWeight="800" fontStyle="italic" fill="currentColor">x²</text>
    </>
  );
}

const SPECTRUM = ["#ff5a5f", "#ff9f45", "#ffe15a", "#5fe08a", "#53b8ff", "#a583ff"];
function Physics() {
  return (
    <>
      <path className="sa-draw" pathLength="1" d="M0 104L86 78" stroke="#ffffff" strokeWidth="5" {...LINE} />
      {SPECTRUM.map((colour, n) => <path key={colour} className="sa-draw is-late" pathLength="1" d={`M${139 + n * 3.3} ${58 + n * 6}L252 ${38 + n * 17}`} stroke={colour} strokeWidth={9 + n * 0.6} {...LINE} strokeLinecap="butt" />)}
      <path d="M87 78L138 55L157 92Z" fill="#ffffff" opacity=".3" />
      <path d="M118 20L168 112H68Z" fill="#ffffff" fillOpacity=".13" stroke="#ffffff" strokeWidth="4" strokeLinejoin="round" />
    </>
  );
}

function Chemistry() {
  return (
    <>
      <path d="M94 74L62 118Q58 126 68 126H172Q182 126 178 118L146 74Z" fill="var(--hi)" />
      <path d="M94 74Q107 67 120 74T146 74L152 82H88Z" fill="var(--hi)" />
      <g className="sa-bubbles" fill="var(--card)"><circle cx="96" cy="112" r="6" /><circle cx="122" cy="102" r="4" /><circle cx="144" cy="114" r="7" /></g>
      <g className="sa-bubbles is-late" fill="var(--lt)"><circle cx="112" cy="56" r="5" /><circle cx="128" cy="42" r="3.5" /><circle cx="118" cy="26" r="2.5" /></g>
      <path d="M100 14H140M106 14V52L60 116Q52 130 68 130H172Q188 130 180 116L134 52V14" stroke="currentColor" strokeWidth="5" {...LINE} />
      <g stroke="currentColor" strokeWidth="3" {...LINE} opacity=".55"><path d="M204 38l13 7.500v15l-13 7.5-13-7.500v-15z" /><path d="M36 30l10 6v12l-10 6-10-6V36z" /><path d="M46 48l12 7" /></g>
    </>
  );
}

// Two strands that cross every 60 units, with the pairs between them. One turn is 120 wide,
// so moving by 120 brings the drawing back to where it began.
const wave = (sign) => Array.from({ length: 61 }, (_, n) => `${n ? "L" : "M"}${n * 6} ${(70 + sign * 38 * Math.sin((n * Math.PI) / 10)).toFixed(1)}`).join("");
const PAIRS = Array.from({ length: 24 }, (_, n) => ({ x: n * 15 + 7.5, h: 38 * Math.sin(((n * 15 + 7.5) * Math.PI) / 60) }));
function Biology() {
  return (
    <g className="sa-helix">
      {PAIRS.map(({ x, h }) => <g key={x} strokeWidth="4.5" {...LINE}><path d={`M${x} ${(70 - h).toFixed(1)}V70`} stroke="var(--lt)" /><path d={`M${x} 70V${(70 + h).toFixed(1)}`} stroke="currentColor" opacity=".5" /></g>)}
      <path d={wave(1)} stroke="var(--hi)" strokeWidth="8" {...LINE} />
      <path d={wave(-1)} stroke="currentColor" strokeWidth="8" {...LINE} />
    </g>
  );
}

function English() {
  return (
    <>
      <text x="18" y="88" fontSize="96" fontFamily="Georgia, serif" fontWeight="700" fill="var(--hi)">“</text>
      <text x="124" y="98" fontSize="92" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="700" fill="currentColor">Aa</text>
      <path className="sa-draw" pathLength="1" d="M66 120Q84 108 98 118T130 118T162 117T190 112" stroke="var(--hi)" strokeWidth="5" {...LINE} />
      <g className="sa-pen"><path d="M190 112L198 88L220 40L234 47L211 94Z" fill="var(--hi)" /><path d="M190 112L198 88L211 94Z" fill="currentColor" /></g>
    </>
  );
}

function Science() {
  return (
    <>
      <g stroke="currentColor" strokeWidth="2" {...LINE} opacity=".45"><circle cx="120" cy="70" r="34" /><circle cx="120" cy="70" r="49" /><circle cx="120" cy="70" r="64" /></g>
      <circle className="sa-pop" cx="120" cy="70" r="19" fill="var(--hi)" />
      <g className="sa-orbit"><circle cx="144" cy="46" r="5.5" fill="var(--lt)" /></g>
      <g className="sa-orbit is-slow"><circle cx="78" cy="95" r="10" fill="#6fd3ff" /><path d="M70 92Q76 88 80 93T87 96" stroke="#1f8a5b" strokeWidth="4" {...LINE} /></g>
      <g className="sa-orbit is-slower"><circle cx="175" cy="38" r="12" fill="#ff9d6b" /><path d="M156 46L194 30" stroke="var(--lt)" strokeWidth="4" {...LINE} /></g>
    </>
  );
}

function SocialScience() {
  return (
    <>
      <circle cx="112" cy="76" r="54" fill="var(--lt)" />
      <g stroke="currentColor" strokeWidth="2.5" {...LINE}>
        <circle cx="112" cy="76" r="54" strokeWidth="4" />
        <g opacity=".42"><ellipse cx="112" cy="76" rx="24" ry="54" /><path d="M58 76H166M112 22V130M66 48H158M66 104H158" /></g>
      </g>
      <path className="sa-draw" pathLength="1" d="M80 100Q92 50 146 60" stroke="var(--hi)" strokeWidth="5" {...LINE} />
      <circle cx="80" cy="100" r="7" fill="var(--hi)" />
      <g className="sa-pin"><path d="M146 60C134 44 128 36 128 27A18 18 0 0 1 164 27C164 36 158 44 146 60Z" fill="var(--hi)" stroke="var(--card)" strokeWidth="3" /><circle cx="146" cy="27" r="6.5" fill="var(--card)" /></g>
      <path d="M204 92l5 13 13 5-13 5-5 13-5-13-13-5 13-5z" fill="currentColor" opacity=".8" />
    </>
  );
}

// The main letter, with others of the same script around it
function Script({ lang, main, around }) {
  return (
    <g lang={lang} fontFamily='"Nirmala UI", "Noto Sans Devanagari", "Noto Sans Kannada", "Kohinoor Devanagari", "Kannada Sangam MN", sans-serif'>
      <g className="sa-letters" fill="currentColor" opacity=".38">
        {around.map((letter, n) => <text key={letter} x={[34, 206, 40, 202][n]} y={[52, 54, 118, 120][n]} fontSize="36" {...SCRIPT}>{letter}</text>)}
      </g>
      <text className="sa-pop" x="120" y="110" fontSize="104" {...SCRIPT} fill="var(--hi)">{main}</text>
    </g>
  );
}
const Hindi = () => <Script lang="hi" main="अ" around={["क", "ख", "ग", "म"]} />;
const Kannada = () => <Script lang="kn" main="ಅ" around={["ಕ", "ಗ", "ಮ", "ನ"]} />;

function Accounts() {
  return (
    <>
      <path d="M120 24V124M84 126H156" stroke="currentColor" strokeWidth="6" {...LINE} />
      <g className="sa-beam">
        <path d="M46 34H194" stroke="var(--hi)" strokeWidth="6" {...LINE} />
        {[46, 194].map((x) => (
          <g key={x}>
            <path d={`M${x} 34L${x - 26} 88M${x} 34L${x + 26} 88`} stroke="currentColor" strokeWidth="2.5" {...LINE} opacity=".7" />
            <path d={`M${x - 32} 88H${x + 32}Q${x + 26} 108 ${x} 108T${x - 32} 88Z`} fill="currentColor" />
            <circle cx={x} cy="73" r="15" fill="var(--hi)" /><text x={x} y="80" fontSize="19" fontWeight="800" textAnchor="middle" fill="var(--card)">₹</text>
          </g>
        ))}
      </g>
      <circle cx="120" cy="34" r="8" fill="currentColor" />
    </>
  );
}

function Economics() {
  return (
    <>
      <path d="M52 14V122H212" stroke="currentColor" strokeWidth="4" {...LINE} />
      <path d="M52 69H128V122" stroke="currentColor" strokeWidth="2.5" strokeDasharray="2 8" {...LINE} />
      <path className="sa-draw" pathLength="1" d="M72 24Q108 66 192 104" stroke="var(--hi)" strokeWidth="6" {...LINE} />
      <path className="sa-draw is-late" pathLength="1" d="M72 108Q140 78 190 22" stroke="var(--two)" strokeWidth="6" {...LINE} />
      <circle className="sa-pop" cx="128" cy="73" r="10" fill="currentColor" />
      <g fontSize="18" fontWeight="800"><text x="200" y="110" fill="var(--hi)">D</text><text x="198" y="28" fill="var(--two)">S</text></g>
    </>
  );
}

function Business() {
  return (
    <>
      <path d="M58 56H182V126H58Z" fill="var(--lt)" />
      <path d="M67 68H115V114H67Z" fill="#8fd6ff" /><path d="M128 74H166V126H128Z" fill="var(--card)" /><circle cx="158" cy="102" r="3" fill="var(--hi)" />
      <path d="M75 107L82 100M85 107L96 96" stroke="#ffffff" strokeWidth="3.5" {...LINE} />
      {[0, 1, 2, 3, 4, 5].map((n) => <path key={n} d={`M${54 + n * 22} 22H${76 + n * 22}V52A11 11 0 0 1 ${54 + n * 22} 52Z`} fill={n % 2 ? "#ffffff" : "var(--hi)"} />)}
      <path d="M36 128H204" stroke="currentColor" strokeWidth="5" {...LINE} />
      <g className="sa-sign"><path d="M81 74L91 66L101 74" stroke="var(--card)" strokeWidth="2.5" {...LINE} /><rect x="69" y="74" width="44" height="19" rx="4" fill="var(--card)" /><text x="91" y="88" fontSize="12.5" fontWeight="800" textAnchor="middle" letterSpacing=".5" fill="#ffffff">OPEN</text></g>
    </>
  );
}

const ART = { Maths, Physics, Chemistry, Biology, English, Science, "Social Science": SocialScience, Hindi, Kannada, Accounts, Economics, "Business Studies": Business };

export default function SubjectArt({ name }) {
  const Drawing = ART[name];
  return Drawing ? <svg className="hm-sub-art" viewBox="0 0 240 140" aria-hidden="true"><Drawing /></svg> : null;
}
