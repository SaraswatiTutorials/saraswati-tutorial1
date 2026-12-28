// The reading and doing parts of the English and Science pages: a shelf of books that turn to face
// you, four experiments for a Sunday at home, and question cards that flip over.
import { useState } from "react";
import { Bug, Cat, CloudSun, Droplets, Feather, Flower2, GlassWater, Hand, Home, PiggyBank, Rainbow, Rocket, RotateCw, Sparkles, Spool, Umbrella, WandSparkles } from "lucide-react";

const BOOKS = [
  { title: "The Very Hungry Caterpillar", by: "Eric Carle", classes: "Classes 1 and 2", Icon: Bug, cloth: ["#65a30d", "#1a2e05"], why: "Days of the week, counting and food words, in a story children soon know by heart." },
  { title: "The Gruffalo", by: "Julia Donaldson", classes: "Classes 1 to 3", Icon: Cat, cloth: ["#b45309", "#3b1a05"], why: "Rhyme on every page. Read it aloud and let your child finish the line." },
  { title: "Charlotte’s Web", by: "E. B. White", classes: "Classes 4 and 5", Icon: PiggyBank, cloth: ["#db2777", "#4a0d2b"], why: "A first long book. Clear, simple sentences, and words that save a life." },
  { title: "Matilda", by: "Roald Dahl", classes: "Classes 4 to 6", Icon: WandSparkles, cloth: ["#7c3aed", "#26104f"], why: "A girl who reads everything. Full of describing words worth borrowing for essays." },
  { title: "Swami and Friends", by: "R. K. Narayan", classes: "Classes 6 to 8", Icon: Home, cloth: ["#e11d48", "#4c0519"], why: "School, cricket and exams in Malgudi, by a writer who made his home in Mysuru." },
  { title: "The Blue Umbrella", by: "Ruskin Bond", classes: "Classes 6 to 8", Icon: Umbrella, cloth: ["#0284c7", "#082f49"], why: "A short book set in the hills. A lesson in how to describe a place in a few words." },
  { title: "Animal Farm", by: "George Orwell", classes: "Classes 9 to 12", Icon: Feather, cloth: ["#dc2626", "#450a0a"], why: "A small book with a big idea. Good practice for theme and character answers." },
  { title: "Wings of Fire", by: "A. P. J. Abdul Kalam with Arun Tiwari", classes: "Classes 9 to 12", Icon: Rocket, cloth: ["#d97706", "#451a03"], why: "The life of a boy from Rameswaram who became President. Plain, honest English." },
];

export function Shelf() {
  return (
    <ul className="sx-shelf" tabIndex={0} aria-label="Eight books, class by class">
      {BOOKS.map(({ title, by, classes, Icon, cloth, why }, n) => (
        <li key={title} data-reveal style={{ "--rd": `${(n % 4) * 0.08}s`, "--cloth": cloth[0], "--deep": cloth[1] }}>
          <div className="sx-book-stage" aria-hidden="true">
            <div className="sx-book"><span className="sx-book-back" /><span className="sx-book-pages" /><span className="sx-book-spine" />
              <span className="sx-book-front"><Icon /><b>{title}</b><small>{by}</small></span>
            </div>
          </div>
          <p className="sx-book-class">{classes}</p>
          <h3>{title}</h3>
          <p className="sx-book-by">{by}</p>
          <p>{why}</p>
        </li>
      ))}
    </ul>
  );
}

const TRIALS = [
  { title: "Turmeric that turns red", kind: "Chemistry", Icon: Droplets, tint: "#fbbf24", need: "Turmeric, water, paper, soap", todo: "Paint a paper with turmeric paste and let it dry. Now draw on it with a wet bar of soap.", why: "Turmeric is an indicator. Soap is a base, and it turns yellow turmeric reddish brown. Lemon juice brings the yellow back." },
  { title: "A flower that drinks colour", kind: "Biology", Icon: Flower2, tint: "#f472b6", need: "A white flower, water, food colour", todo: "Cut the stem at a slant, stand it in strongly coloured water, and leave it overnight.", why: "Thin tubes called xylem carry water up the stem to the petals. The colour shows you the way it went." },
  { title: "A phone made of string", kind: "Physics", Icon: Spool, tint: "#60a5fa", need: "Two paper cups, about 5 metres of string", todo: "Join the two cups with the string through the bottoms. Pull it tight, and let one person whisper.", why: "Sound is a vibration, and it travels along the tight string. Let the string go loose and the voice is gone." },
  { title: "A rainbow on the wall", kind: "Physics", Icon: Rainbow, tint: "#a78bfa", need: "A glass of water, white paper, morning sun", todo: "Hold the glass in the sunlight near a window, above the paper. Tilt it slowly until the colours appear.", why: "Water bends each colour in sunlight by a slightly different angle, so white light opens out into seven colours." },
];

export function Trials() {
  return (
    <ol className="sx-trials">
      {TRIALS.map(({ title, kind, Icon, tint, need, todo, why }, n) => (
        <li key={title} data-reveal style={{ "--rd": `${(n % 2) * 0.1}s`, "--tint": tint }}>
          <div className="sx-card" data-tilt>
            <span className="sx-trial-icon" aria-hidden="true"><Icon /></span>
            <p className="sx-trial-kind">{kind}</p>
            <h3>{title}</h3>
            <dl>
              <div><dt>You need</dt><dd>{need}</dd></div>
              <div><dt>Do this</dt><dd>{todo}</dd></div>
              <div className="is-why"><dt>Why it works</dt><dd>{why}</dd></div>
            </dl>
          </div>
        </li>
      ))}
    </ol>
  );
}

const ENGLISH_CARDS = [
  { tag: "Word origins", Icon: Droplets, q: "Which word for hair wash came to English from Hindi?", a: "Shampoo", more: "From chāmpo, to press or massage. Bungalow, pyjamas, jungle and loot came from India too." },
  { tag: "Word origins", Icon: Sparkles, q: "Which English word for a boat began in Tamil?", a: "Catamaran", more: "From kattumaram: kattu means tie, and maram means wood. Logs tied together." },
  { tag: "Spelling", Icon: Hand, q: "Why does knee begin with a k?", a: "People once said it", more: "Hundreds of years ago the k in knee, knife and knight was spoken aloud. The sound went away. The letter stayed." },
  { tag: "Alphabet", Icon: Cat, q: "Which short sentence uses all 26 letters?", a: "The quick brown fox jumps over the lazy dog", more: "A sentence like this is called a pangram. Ask your child to check every letter." },
  { tag: "Grammar", Icon: Rocket, q: "Can one word be a full sentence?", a: "Go.", more: "Yes. In an order, the subject “you” is understood, so a verb alone is enough." },
  { tag: "Punctuation", Icon: Feather, q: "What are its and it’s, really?", a: "Two different words", more: "It’s always means it is or it has. If you cannot say it is or it has, write its." },
];
const SCIENCE_CARDS = [
  { tag: "Physics", Icon: CloudSun, q: "Why is the sky blue?", a: "Air scatters blue light the most", more: "Sunlight has every colour. The tiny molecules of air send blue in all directions, so blue reaches us from the whole sky." },
  { tag: "Biology", Icon: Flower2, q: "A tree weighs tonnes. Where did it all come from?", a: "Mostly from the air", more: "Leaves take in carbon dioxide and build it into sugar and wood. Very little of a tree’s dry weight comes from the soil." },
  { tag: "Chemistry", Icon: Droplets, q: "Why do onions make you cry?", a: "Your eyes are washing out an acid", more: "Cutting an onion releases a gas. It meets the water in your eyes, makes a weak acid, and tears rush in to clear it." },
  { tag: "Physics", Icon: Rocket, q: "A hammer and a feather are dropped on the Moon. Which lands first?", a: "Both together", more: "An Apollo 15 astronaut tried it in 1971. With no air to hold the feather back, they landed at the same moment." },
  { tag: "Chemistry", Icon: GlassWater, q: "Why does a cut apple turn brown?", a: "Oxygen and an enzyme", more: "Cutting lets air reach an enzyme inside the apple, and brown compounds form. Lemon juice slows it down." },
  { tag: "Biology", Icon: Hand, q: "Which clear part of your body has no blood vessels?", a: "The cornea", more: "The front window of your eye must stay clear. It gets most of its oxygen straight from the air." },
];

function Flips({ cards }) {
  const [turned, setTurned] = useState([]);
  const flip = (n) => setTurned(turned.includes(n) ? turned.filter((x) => x !== n) : [...turned, n]);
  return (
    <ul className="sx-flips">
      {cards.map(({ tag, Icon, q, a, more }, n) => {
        const on = turned.includes(n);
        return (
          <li key={q} data-reveal style={{ "--rd": `${(n % 3) * 0.08}s` }}>
            <button type="button" aria-expanded={on} className={`sx-flip${on ? " is-on" : ""}`} onClick={() => flip(n)}>
              <span className="sx-flip-in">
                <span className="sx-flip-side is-front">
                  <span className="sx-flip-top"><Icon aria-hidden="true" /><small>{tag}</small></span>
                  <b>{q}</b>
                  <em aria-hidden={on}><RotateCw aria-hidden="true" />Guess, then tap</em>
                </span>
                <span className="sx-flip-side is-back" aria-hidden={!on}><b>{a}</b><span>{more}</span></span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
export const EnglishCards = () => <Flips cards={ENGLISH_CARDS} />;
export const ScienceCards = () => <Flips cards={SCIENCE_CARDS} />;
