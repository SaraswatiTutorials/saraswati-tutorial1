// The red display of a PCO telephone: two lines of 16 characters, each 5 dots by 7.
// Every letter is five columns of dots, one number for each column, with the top dot first.
const FONT = {
  0: "3E5149453E", 1: "00427F4000", 2: "4261514946", 3: "2141454B31", 4: "1814127F10", 5: "2745454539", 6: "3C4A494930", 7: "0171090503", 8: "3649494936", 9: "064949291E",
  A: "7E1111117E", B: "7F49494936", C: "3E41414122", D: "7F4141221C", E: "7F49494941", F: "7F09090901", G: "3E4149497A", H: "7F0808087F", I: "00417F4100", J: "2040413F01",
  K: "7F08142241", L: "7F40404040", M: "7F020C027F", N: "7F0408107F", O: "3E4141413E", P: "7F09090906", Q: "3E4151215E", R: "7F09192946", S: "4649494931", T: "01017F0101",
  U: "3F4040403F", V: "1F2040201F", W: "3F4038403F", X: "6314081463", Y: "0708700807", Z: "6151494543", "+": "08083E0808", "-": "0808080808", _: "4040404040",
};
const COLUMNS = 16;
const STEP = 6; // five columns of dots and a gap

// Every dot is a line of no length with round ends, so a whole line of text is one path
function dots(text, top) {
  let path = "";
  [...text.toUpperCase().slice(0, COLUMNS)].forEach((letter, place) => {
    const columns = FONT[letter];
    if (!columns) return;
    for (let x = 0; x < 5; x += 1) {
      const bits = parseInt(columns.slice(x * 2, x * 2 + 2), 16);
      for (let y = 0; y < 7; y += 1) if (bits & (1 << y)) path += `M${place * STEP + x + 0.5} ${top + y + 0.5}h0`;
    }
  });
  return path;
}

export default function Led({ first, second }) {
  return (
    <svg className="pc-led" viewBox={`-2 -2 ${COLUMNS * STEP + 3} 22`} aria-hidden="true">
      <path d={dots(first, 0)} className="is-first" />
      <path d={dots(second, 11)} />
    </svg>
  );
}
