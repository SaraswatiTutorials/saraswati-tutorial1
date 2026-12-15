// Pencil drawings for the Resources pages. They live in one SVG file and take their
// colours from the page (styles/desk.css), so the same drawing is pencil on paper in
// light mode and chalk on slate in dark mode.
import sprite from "../../assets/resources/doodles.svg";

// Width and height of each drawing
const SIZES = {
  pencil: [320, 60],
  pen: [320, 50],
  compass: [170, 220],
  protractor: [230, 132],
  setsquare: [200, 200],
  ruler: [330, 56],
  openbook: [250, 160],
  books: [220, 180],
  clock: [170, 170],
  admitcard: [220, 160],
  plane: [250, 150],
  specs: [220, 100],
  flask: [160, 200],
  globe: [170, 200],
  bag: [180, 200],
  bottle: [100, 210],
  calendar: [180, 180],
  notebook: [170, 210],
  lamp: [190, 210],
  chai: [130, 170],
  bell: [180, 190],
  watch: [120, 210],
  eraser: [150, 90],
  sharpener: [130, 90],
  leaf: [160, 150],
  atom: [180, 180],
  ring: [260, 100],
  circle: [120, 104],
  underline: [320, 22],
  arrow: [150, 110],
  tick: [64, 56],
  cross: [56, 56],
  line: [12, 600],
};

export default function Doodle({ name, className = "", style }) {
  const [width, height] = SIZES[name];
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={`desk-doodle ${className}`} style={style} aria-hidden="true" focusable="false">
      <use href={`${sprite}#${name}`} width={width} height={height} />
    </svg>
  );
}
