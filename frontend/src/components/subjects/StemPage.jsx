// The Maths, Physics, Chemistry, Biology, English, Science, Social Science, Hindi, Kannada, Accounts, Economics and Business Studies pages: a dark, glowing page with a 3D scene that moves with
// the mouse, a small lab to play with, the syllabus as a journey that lights up as you scroll, and
// cards that tilt under the mouse. Every word about the tuition comes from seo/content.js; SubjectPage
// hands the page over with its search data.
import { Fragment, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpenText, Calculator, Check, ChevronRight, Feather, GraduationCap, Hexagon, IndianRupee, Landmark, LayoutGrid, Lightbulb, MessageCircle, Mic, Mountain, Package, PenLine, PenTool, Phone, Plus, ReceiptText, Rocket, Scale, Search, Sparkles, Target, UserRound, X } from "lucide-react";
import SiteHeader from "../SiteHeader";
import SiteFooter from "../SiteFooter";
import Seo from "../seo/Seo";
import RichText from "../seo/RichText";
import { LINK_PAGES } from "../../seo/content";
import { CONTACT, absoluteUrl } from "../../seo/site";
import { trackEvent } from "../../utils/analytics";
import { AtomCanvas, CellLab, ElementsLab, HelixCanvas, LatticeCanvas, ParabolaLab, PendulumLab, PhLab, PunnettLab, SurfaceCanvas, TricksLab } from "./stemLab";
import { BookCanvas, MarkingLab, MarksLab, TenseLab } from "./englishLab";
import { BalanceLab, ChaiLab, CircuitLab, CloudCanvas } from "./scienceLab";
import { GlobeCanvas, MapLab, SeatsLab, ShirtLab, TimeLab } from "./socialLab";
import { KiteCanvas, MatraLab, SandhiLab, SentenceLab, TraceLab } from "./hindiLab";
import { KagunitaLab, KannadaSandhi, KannadaTrace, OttaksharaLab, PalaceCanvas, StreetLab, VerbLab } from "./kannadaLab";
import { AdjustLab, CoinCanvas, DetectiveLab, EquationLab, PartnerLab, RulesLab, TrailLab } from "./accountsLab";
import { AverageLab, BankLab, BudgetLab, CityCanvas, ElasticLab, MarketLab, ShiftLab } from "./economicsLab";
import { CaseLab, FormsLab, LaunchLab, LoanLab, OfficeCanvas, SpanLab, WeddingLab } from "./businessLab";
import { AccountsCards, AccountsTasks, BusinessCards, BusinessTasks, EconomicsCards, EconomicsTasks, EnglishCards, HindiShelf, IdiomCards, KannadaShelf, ProverbCards, ScienceCards, Shelf, SocialCards, Trials, Trips } from "./subjectExtras";
import { SUBJECT_PHOTOS } from "./photos";
import PhotoCredit from "../PhotoCredit";
import "../../styles/stem.css";
import "../../styles/english-science.css";
import "../../styles/social-hindi.css";
import "../../styles/kannada.css";
import "../../styles/accounts.css";
import "../../styles/economics.css";
import "../../styles/business.css";

// Formulas floating round the 3D scene: true statements only.
// more: labs and lists inside the page. "after" is the section they follow, counted from 0;
// without it, the first; "end" puts it just before the questions. list: its parts reveal by themselves.
export const STEM_LOOKS = {
  "/maths-home-tuition-bangalore": {
    id: "maths", Scene: SurfaceCanvas, Lab: ParabolaLab,
    lab: { tag: "Try it", title: "Move the sliders. Watch the graph change.", text: "This is how a good maths tutor makes a chapter click: you change a, b and c, and see the roots, the vertex and the discriminant change with them." },
    // A second lab, after the syllabus
    more: { Block: TricksLab, tag: "Mental maths", title: "Three tricks worth knowing by heart", text: "Square 85 in your head, multiply any two-digit number by 11, or tell if a number divides by 9, in seconds. Pick a number and watch the working, step by step. Each trick is a piece of algebra in disguise." },
    chips: ["a² + b² = c²", "∫₀¹ x² dx = ⅓", "e^(iπ) + 1 = 0", "sin²θ + cos²θ = 1", "d/dx xⁿ = nxⁿ⁻¹", "π ≈ 3.14159"],
  },
  "/physics-home-tuition-bangalore": {
    id: "physics", Scene: AtomCanvas, Lab: PendulumLab,
    lab: { tag: "Try it", title: "Change the string. Change the planet.", text: "A pendulum is one of the first oscillations a physics student meets. Change its length or take it to the Moon, and the swing follows T = 2π√(L/g), at its real speed." },
    chips: ["F = ma", "E = mc²", "v = u + at", "V = IR", "λ = h / p", "c ≈ 3 × 10⁸ m/s"],
  },
  "/chemistry-home-tuition-bangalore": {
    id: "chemistry", Scene: LatticeCanvas, Lab: PhLab,
    lab: { tag: "Try it", title: "Pick a liquid. Watch the indicator change.", text: "Universal indicator turns a different colour at every pH. Try lemon juice, then bleach, and see why each step on the pH scale means ten times more, or less, H⁺." },
    // A second lab, after the syllabus
    more: { Block: ElementsLab, tag: "Tap an element", title: "The first 20 elements, and where their electrons sit", text: "Every Class 9 student learns these twenty. Tap one to see its shells fill up, its valency, and one thing worth remembering about it." },
    chips: ["H₂O", "NaCl", "pH = −log[H⁺]", "PV = nRT", "1 mol ≈ 6.022 × 10²³", "CH₄ + 2O₂ → CO₂ + 2H₂O"],
  },
  "/biology-home-tuition-bangalore": {
    id: "biology", Scene: HelixCanvas, Lab: PunnettLab,
    lab: { tag: "Try it", title: "Cross two pea plants. Predict their children.", text: "Gregor Mendel found the rules of heredity by crossing pea plants. Pick each parent's genes and watch the Punnett square fill in, with the same ratios he found." },
    // A second lab, after the syllabus
    more: { Block: CellLab, tag: "Tap a part", title: "Inside a plant cell and an animal cell", text: "Switch between the two cells and tap any part to see what it does. Can you spot the three things a plant cell has that an animal cell does not?" },
    chips: ["DNA → RNA → protein", "A–T · G–C", "6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂", "Tt × Tt → 3 : 1", "46 chromosomes per body cell", "ATP: the cell's energy"],
  },
  "/english-tuition-bangalore": {
    id: "english", Scene: BookCanvas, Lab: TenseLab,
    lab: { tag: "Try it", title: "Step into the tense time machine", text: "Tenses are only about time. Move one sentence through all twelve, make it say no, turn it into a question, and watch where it lands on the line." },
    more: [
      { after: 0, id: "marks", Block: MarksLab, tag: "One small mark", title: "A comma can save Grandma", text: "The words stay the same. One mark moves, and the meaning turns upside down. This is why examiners look so closely at punctuation." },
      { after: 1, id: "shelf", Block: Shelf, list: true, tag: "The reading shelf", title: "Eight books worth reading, class by class", text: "Nothing builds English like a good book. These eight have been loved by children, parents and teachers for years." },
      { after: 3, id: "marking", Block: MarkingLab, tag: "Be the examiner", title: "Pick up the red pen", text: "A child wrote this page, and a few marks are leaking out of it. Tap every word you would correct." },
      { after: "end", id: "cards", Block: EnglishCards, list: true, tag: "Word secrets", title: "Six small secrets of the English language", text: "Read the question, make a guess, then turn the card over." },
    ],
    chips: ["Once upon a time…", "their · there · they’re", "Who? What? Why?", "“Read it aloud.”", "noun + verb = sentence", "Show, don’t tell"],
  },
  "/science-tuition-bangalore": {
    id: "science", Scene: CloudCanvas, Lab: CircuitLab,
    lab: { tag: "Physics, live", title: "Build a circuit. Then break it.", text: "Join the bulbs in series or in parallel, add cells, and take a bulb out. The numbers follow Ohm's law, the same way they do in the Class 10 paper." },
    more: [
      { after: 0, id: "chai", Block: ChaiLab, tag: "All three together", title: "One pan of chai, three sciences", text: "Physics, chemistry and biology are not three separate books. They are all at work in your kitchen every morning. Tap the dots and find them." },
      { after: 2, id: "balance", Block: BalanceLab, tag: "Chemistry, live", title: "Balance it, and watch the scale go level", text: "Unbalanced equations are one of the easiest ways to lose a mark. Change the numbers until every atom that goes in also comes out." },
      { after: 3, id: "trials", Block: Trials, list: true, tag: "Sunday science", title: "Four experiments with things you already have", text: "Each one takes a few minutes to set up, and each one explains a chapter. Do them together with your child." },
      { after: "end", id: "cards", Block: ScienceCards, list: true, tag: "Guess first", title: "Six questions children ask, answered", text: "Good scientists guess before they look. Make your guess, then turn the card over." },
    ],
    chips: ["V = IR", "2H₂ + O₂ → 2H₂O", "Leaf + sunlight → food", "speed = distance ÷ time", "pH 7 is neutral", "The cell: the unit of life"],
  },
  "/social-science-tuition-bangalore": {
    id: "social", Scene: GlobeCanvas, Lab: TimeLab, icons: [Landmark, Mountain, Scale, IndianRupee],
    lab: { tag: "History, live", title: "Walk through 4,500 years of India", text: "Slide through time and watch the story move across the map, from the reservoirs of Dholavira to the first Republic Day." },
    more: [
      { after: 0, id: "map", Block: MapLab, tag: "Geography, live", title: "Can you pin it on the map?", text: "The map question has some of the easiest marks in the paper. Eight places, no labels. Only the rivers and two lines are there to help you." },
      { after: 1, id: "seats", Block: SeatsLab, tag: "Civics, live", title: "Win the Lok Sabha", text: "No party has a majority. Bring partners together, cross the line, and see why coalitions happen, and why they break." },
      { after: 2, id: "shirt", Block: ShirtLab, tag: "Economics, live", title: "Follow a shirt from the field to the shop", text: "Everyone on the way adds something. So how much did the country really make? This is the idea behind GDP, in one shirt." },
      { after: 3, id: "trips", Block: Trips, list: true, tag: "Sunday outings", title: "Your textbook is all over Bangalore", text: "Four places, one for each part of the subject. Go early, carry water, and ask the question on the way." },
      { after: "end", id: "cards", Block: SocialCards, list: true, tag: "Guess first", title: "Six questions that make you look at a map again", text: "Make a guess, then turn the card over." },
    ],
    chips: ["1857 · 1930 · 1947", "We, the people of India", "23½° N", "Why there? Why then?", "One person, one vote", "₹ in → ₹ out"],
  },
  "/hindi-tuition-bangalore": {
    id: "hindi", Scene: KiteCanvas, Lab: MatraLab,
    lab: { tag: "Try it", title: "The matra machine", text: "Pick a letter, then a matra, and see the sound change. Once a child knows the letters and these twelve, most Hindi words can be read aloud." },
    more: [
      { after: 0, id: "trace", Block: TraceLab, tag: "Use your finger", title: "Trace your first letters", text: "Hindi letters hang from a line, like clothes on a rope. Draw over the letter and fill it with colour." },
      { after: 1, id: "shelf", Block: HindiShelf, list: true, tag: "The Hindi shelf", title: "Eight stories and poems worth reading aloud", text: "Ten minutes of reading aloud a day does more than a page of rules. Start with the one your child laughs at." },
      { after: 2, id: "sentence", Block: SentenceLab, tag: "The big secret", title: "Who does the verb listen to?", text: "In Hindi the verb changes for a boy, a girl, or many. Then the past tense comes, and it listens to someone else. Try all three days." },
      { after: 3, id: "sandhi", Block: SandhiLab, tag: "Word puzzle", title: "Two words walk in, one walks out", text: "Sandhi looks like a list of rules. It is really just what happens when you say two words quickly." },
      { after: "end", id: "cards", Block: IdiomCards, list: true, tag: "मुहावरे", title: "Six Hindi idioms, and what they really mean", text: "The words say one thing and mean another. Guess the meaning, then turn the card over." },
    ],
    chips: ["अ आ इ ई", "नमस्ते!", "कि ≠ की", "एक, दो, तीन", "स्वर + व्यंजन", "क से कबूतर"],
  },
  "/kannada-tuition-bangalore": {
    id: "kannada", Scene: PalaceCanvas, Lab: KagunitaLab,
    lab: { tag: "Try it", title: "The kagunita machine", text: "Pick a letter, then a vowel, and see what changes, in gold. The same few marks work on every letter, so there is far less to learn than it looks." },
    more: [
      { after: 0, id: "trace", Block: KannadaTrace, tag: "Use your finger", title: "Letters as round as laddoos", text: "Kannada letters are made of curves. The story goes that people wrote on palm leaves, and straight lines would tear them." },
      { after: 0, id: "ottakshara", Block: OttaksharaLab, tag: "Letter puzzle", title: "Find the letter that hides below", text: "When two consonants meet, the second one goes downstairs. That is ottakshara, and your whole family is written with it." },
      { after: 1, id: "street", Block: StreetLab, tag: "New to Bangalore?", title: "Take an auto to your first conversations", text: "Four stops, twelve sentences. Learn them this week and use them on the way to school." },
      { after: 2, id: "verb", Block: VerbLab, tag: "The big secret", title: "The verb already knows who did it", text: "In Kannada the end of the verb changes with the person and the time. Try it, then hide the first word." },
      { after: 3, id: "shelf", Block: KannadaShelf, list: true, tag: "The Kannada shelf", title: "Eight books and poems to grow up with", text: "Read a little aloud every day. Start with the rhymes, even with an older child: they are the easiest way in." },
      { after: 4, id: "sandhi", Block: KannadaSandhi, tag: "Word puzzle", title: "Two words walk in, one walks out", text: "Say two words quickly and they join. Kannada has three ways of its own to do it, and borrows a few more from Sanskrit." },
      { after: "end", id: "cards", Block: ProverbCards, list: true, tag: "ಗಾದೆ", title: "Six Kannada proverbs, and what they really mean", text: "The proverb question asks for the meaning in your own words. Guess first, then turn the card over." },
    ],
    chips: ["ಅ ಆ ಇ ಈ", "ನಮಸ್ಕಾರ!", "ಬಲ ≠ ಬಾಲ", "ಒಂದು, ಎರಡು, ಮೂರು", "ಸ್ವರ + ವ್ಯಂಜನ", "ಬನ್ನಿ, ಕಲಿಯೋಣ"],
    icons: [PenTool, LayoutGrid, BookOpenText, Feather],
  },
  "/accounts-tuition-bangalore": {
    id: "accounts", Scene: CoinCanvas, Lab: EquationLab, branches: { tag: "Three rules", icons: [UserRound, Package, ReceiptText] },
    lab: { tag: "Try to break it", title: "The equation that is always equal", text: "Assets = liabilities + capital. Tap anything that can happen in a small business, in any order, and try to make the two sides differ." },
    more: [
      { after: 0, id: "trail", Block: TrailLab, tag: "Ledgers to balance sheets", title: "Follow one bill through all the books", text: "Six pages, one figure. Once you see how it travels, the whole of Class 11 has a map." },
      { after: 1, id: "rules", Block: RulesLab, tag: "Play it", title: "Which account is debited?", text: "Eight things that happen in a real business. Decide, and the entry writes itself in the journal." },
      { after: 2, id: "detective", Block: DetectiveLab, tag: "Be the detective", title: "This trial balance will not tally", text: "Three pages, one mistake on each. The size of the difference tells you where to look." },
      { after: 2, id: "adjust", Block: AdjustLab, tag: "Final accounts", title: "Every adjustment has two homes", text: "Marks are easy to lose here in Class 11. Add the adjustments one by one, then forget one on purpose." },
      { after: 3, id: "partner", Block: PartnerLab, tag: "Class 12", title: "A new partner wants a slice", text: "Who gives it up? The outer ring is the old share, the inner ring is the new one. The answer decides who gets the goodwill money." },
      { after: 4, id: "tasks", Block: AccountsTasks, list: true, tag: "Real money", title: "Four things to try at home", text: "Accounts was made for real life. Each of these takes a chapter out of the book and puts it in your hand." },
      { after: "end", id: "cards", Block: AccountsCards, list: true, tag: "Guess first", title: "Six questions that catch out new students", text: "Make a guess, then turn the card over." },
    ],
    chips: ["Dr = Cr", "To Cash A/c", "Balance c/d", "Journal → Ledger", "1,00,000", "A = L + C"],
  },
  "/economics-tuition-bangalore": {
    id: "economics", Scene: CityCanvas, Lab: MarketLab,
    lab: { tag: "Try it", title: "Who decides the price of a mango?", text: "Not the seller alone, and not the buyer alone. Pick what happened this week, set a price, and then let the market settle." },
    more: [
      { after: 0, id: "average", Block: AverageLab, tag: "Statistics, live", title: "A film star walks into a chai shop", text: "Suddenly the average customer is rich. Mean, median and mode all say “average”, and they can tell very different stories." },
      { after: 1, id: "shift", Block: ShiftLab, tag: "Play it", title: "Does the curve shift, or do we move along it?", text: "Eight pieces of news about one cup of filter coffee. Decide what each one does to demand, and watch the graph." },
      { after: 2, id: "elastic", Block: ElasticLab, tag: "Micro, live", title: "Raise the price. Do you earn more?", text: "For salt, yes. For one brand of soap, no. This is elasticity, and every shopkeeper knows it without the word." },
      { after: 3, id: "bank", Block: BankLab, tag: "Macro, live", title: "How ₹1,000 turns into thousands", text: "A bank keeps a part of each deposit and lends the rest. The rest comes back as a new deposit. Follow it round by round." },
      { after: 3, id: "budget", Block: BudgetLab, tag: "Class 12", title: "You are the finance minister", text: "Every plan costs money or brings it in. Make your choices, and see what happens to the three deficits." },
      { after: 4, id: "tasks", Block: EconomicsTasks, list: true, tag: "Out in the world", title: "Four ways to see economics this week", text: "It is all around you: in the vegetable market, in old bills, in the news and in your family’s stories." },
      { after: "end", id: "cards", Block: EconomicsCards, list: true, tag: "Guess first", title: "Six questions that make you think like an economist", text: "Make a guess, then turn the card over." },
    ],
    chips: ["Demand = supply", "Price ↑ → quantity ↓", "C + I + G + (X − M)", "Mean ≠ median", "MU ÷ P", "1 ÷ LRR"],
  },
  "/business-studies-tuition-bangalore": {
    id: "business", Scene: OfficeCanvas, Lab: SpanLab, steps: { tag: "Case studies", icons: [BookOpenText, Search, Target, PenLine] },
    lab: { tag: "Try it", title: "64 workers. How many bosses?", text: "Decide how many people each manager looks after. The company grows tall or flat in front of you. Then send a message down, and count the steps." },
    more: [
      { after: 0, id: "forms", Block: FormsLab, tag: "Class 11", title: "The business fails. Does the family lose its home?", text: "The red water is debt. Some forms of business have a wall between the shop and the house. Some do not." },
      { after: 0, id: "wedding", Block: WeddingLab, tag: "Class 12", title: "Every wedding has a management team", text: "Eight moments from one family wedding, and five functions of management. Match each moment to its floor." },
      { after: 1, id: "case", Block: CaseLab, tag: "Play it", title: "Find the clue, name the idea, write the answer", text: "Four short cases. In each, one line gives the answer away. Find it, and a full answer writes itself." },
      { after: 2, id: "loan", Block: LoanLab, tag: "Finance, live", title: "Borrow money, or sell shares?", text: "A loan can double what each share earns, or turn it into a loss. It all depends on one number." },
      { after: 3, id: "launch", Block: LaunchLab, tag: "Marketing, live", title: "Launch a ragi cookie", text: "Pick your customer, then the product, the price, the place and the promotion. A good mix speaks to one person." },
      { after: 4, id: "tasks", Block: BusinessTasks, list: true, tag: "Out in the city", title: "Four ways to meet a real business", text: "Bangalore is the best textbook for this subject. Each of these takes less than an hour." },
      { after: "end", id: "cards", Block: BusinessCards, list: true, tag: "Guess first", title: "Six questions about the world of business", text: "Make a guess, then turn the card over." },
    ],
    chips: ["Plan → organise → staff", "Unity of command", "4 Ps", "EPS = profit ÷ shares", "Fayol: 14 principles", "SEBI"],
  },
};
const COVER_ICONS = [PenTool, BookOpenText, PenLine, Feather, Mic];
const BRANCH_ICONS = [Calculator, LayoutGrid, Hexagon];

const PLANS_HEADING = "Plans and tutor experience";
const METALS = ["bronze", "silver", "gold"];
const LINK = "sx-link";
const STEP_ICONS = [Lightbulb, Target, Rocket];

// "Classes 1 to 5: number sense…" → ["Classes 1 to 5", "number sense…"]
function splitLabel(text) {
  const match = text.match(/^(.{2,70}?):\s+([\s\S]+)$/);
  return match ? [match[1], match[2]] : [null, text];
}
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// The big mark on each stop of the journey: "Classes 9 and 10" → "9–10", "Class 11" → "11"
function mark(label) {
  const range = label.match(/(\d+)\s*(?:to|and)\s*(\d+)/);
  if (range) return `${range[1]}–${range[2]}`;
  const one = label.match(/(\d+)/);
  return one ? one[1] : null;
}

function kindOf(section, photo) {
  if (section.choice) return "choice";
  if (section.stages) return section.stages[0].classes ? "journey" : "covers";
  if (section.mistakes) return "pitfalls";
  if (/^How .* taught$/.test(section.heading) && photo) return "taught";
  if (/tuition covers$/.test(section.heading)) return "covers";
  if (section.heading === PLANS_HEADING && section.list) return "plans";
  if (/board/i.test(section.heading) && section.list) return "boards";
  if (/branches|golden rules/i.test(section.heading) && section.list) return "branches";
  if (/lose marks/i.test(section.heading) && section.list) return "pitfalls";
  if (section.list && !section.paragraphs && section.list.every((item) => splitLabel(item)[0])) return "journey";
  if ((section.paragraphs?.length || 0) > 1) return "steps";
  return "spotlight";
}

function Heading({ tag, children, center }) {
  return (
    <div className={`sx-head${center ? " is-center" : ""}`} data-reveal>
      <p className="sx-kicker" aria-hidden="true"><Sparkles />{tag}</p>
      <h2>{children}</h2>
    </div>
  );
}

function Journey({ section }) {
  return (
    <section className="sx-section">
      <Heading tag="The syllabus">{section.heading}</Heading>
      <div className="sx-path">
        <span className="sx-path-line" aria-hidden="true"><i /></span>
        <ol>
          {(section.stages || section.list.map((item) => { const [label, text] = splitLabel(item); return { label, text }; })).map(({ label, classes, text }, n) => {
            const big = mark(classes || label);
            return (
              <li key={label + text} data-reveal style={{ "--rd": `${(n % 2) * 0.08}s` }}>
                <span className="sx-stop" aria-hidden="true">{big || <GraduationCap />}</span>
                <div className="sx-card" data-tilt>
                  <h3>{label}</h3>
                  {classes && <p className="sx-stage-classes">{classes}</p>}
                  <p><RichText text={capital(text)} linkClassName={LINK} /></p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

function Boards({ section }) {
  return (
    <section className="sx-section">
      <Heading tag="Every board">{section.heading}</Heading>
      <ul className="sx-boards">
        {section.list.map((item, n) => {
          const [label, text] = splitLabel(item);
          return (
            <li key={item} data-reveal style={{ "--rd": `${n * 0.06}s` }}>
              <div className="sx-card" data-tilt>
                <h3><RichText text={label} linkClassName={LINK} /></h3>
                <p><RichText text={capital(text)} linkClassName={LINK} /></p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// The parts of a subject, side by side, each with its own sign
function Branches({ section, look: { tag = "Three subjects in one", icons = BRANCH_ICONS } = {} }) {
  return (
    <section className="sx-section">
      <Heading tag={tag}>{section.heading}</Heading>
      {section.paragraphs?.map((text, n) => <p key={n} className="sx-lead" data-reveal><RichText text={text} linkClassName={LINK} /></p>)}
      <ul className="sx-branches">
        {section.list.map((item, n) => {
          const [label, text] = splitLabel(item);
          const Icon = icons[n % icons.length];
          return (
            <li key={item} data-reveal style={{ "--rd": `${n * 0.1}s` }}>
              <div className="sx-card" data-tilt>
                <span className="sx-branch-icon" aria-hidden="true"><Icon /></span>
                <h3>{label}</h3>
                <p><RichText text={capital(text)} linkClassName={LINK} /></p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// Where marks go: each card names the slip, and below it, the fix ("… The fix: …")
function Pitfalls({ section }) {
  return (
    <section className="sx-section">
      <Heading tag="Exam sense">{section.heading}</Heading>
      {section.paragraphs?.map((text, n) => <p key={n} className="sx-lead" data-reveal><RichText text={text} linkClassName={LINK} /></p>)}
      <ul className="sx-pitfalls">
        {(section.mistakes || section.list.map((item) => { const [label, text] = splitLabel(item), [slip, fix] = text.split(/\s*The fix:\s*/); return { label, text: slip, fix }; })).map(({ label, text: slip, fix }, n) => {
          return (
            <li key={label} data-reveal style={{ "--rd": `${(n % 2) * 0.08}s` }}>
              <div className="sx-card" data-tilt>
                <h3><span className="sx-slip-mark" aria-hidden="true"><X /></span>{label}</h3>
                <p><RichText text={capital(slip)} linkClassName={LINK} /></p>
                {fix && <p className="sx-fix"><Check aria-hidden="true" /><span><b>The fix: </b><RichText text={fix} linkClassName={LINK} /></span></p>}
              </div>
            </li>
          );
        })}
      </ul>
      {section.tip && <p className="sx-tip" data-reveal><Lightbulb aria-hidden="true" /><span><b>A tip from our tutors: </b><RichText text={section.tip} linkClassName={LINK} /></span></p>}
    </section>
  );
}

// What the tuition covers, each part with its own sign
function Covers({ section, icons = COVER_ICONS }) {
  return (
    <section className="sx-section">
      <Heading tag="What we teach">{section.heading}</Heading>
      <ul className="sx-covers">
        {(section.stages || section.list.map((item) => { const [label, text] = splitLabel(item); return { label, text }; })).map(({ label, text }, n) => {
          const Icon = icons[n % icons.length];
          return (
            <li key={label} data-reveal style={{ "--rd": `${(n % 2) * 0.08}s` }}>
              <div className="sx-card" data-tilt><Icon aria-hidden="true" /><div><h3>{label}</h3><p><RichText text={capital(text)} linkClassName={LINK} /></p></div></div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// Two courses side by side: "Which one is ours?"
function Choice({ section }) {
  return (
    <section className="sx-section">
      <Heading tag="Which one is ours?">{section.heading}</Heading>
      <ul className="sx-choice">
        {section.choice.map(({ label, mark: sign, books, text }, n) => (
          <li key={label} data-reveal style={{ "--rd": `${n * 0.1}s` }}><div className="sx-card" data-tilt><span aria-hidden="true">{sign || label.slice(-1)}</span><h3>{label}</h3><p className="sx-stage-classes">{books}</p><p>{text}</p></div></li>
        ))}
      </ul>
      {section.paragraphs?.map((text, n) => <p key={n} className="sx-lead" data-reveal><RichText text={text} linkClassName={LINK} /></p>)}
    </section>
  );
}

// How a class runs, beside a photo
function Taught({ section, photo }) {
  return (
    <section className="sx-section sx-taught">
      <figure data-reveal>
        <img src={photo.src} srcSet={photo.srcSet} sizes="(min-width: 880px) 520px, calc(100vw - 36px)" width={photo.width} height={photo.height} alt={photo.alt} loading="lazy" decoding="async" />
        <figcaption>{photo.caption}<PhotoCredit credit={photo.credit} className="mt-1" /></figcaption>
      </figure>
      <div>
        <Heading tag="In the class">{section.heading}</Heading>
        <ol>{section.paragraphs.map((text, n) => {
          const [, lead, rest] = text.match(/^(.{2,12}\.)\s([\s\S]+)$/) || [null, "", text]; // "See it. Tutors start…"
          return <li key={n} data-reveal><b aria-hidden="true">{n + 1}</b><span>{lead && <strong>{lead} </strong>}<RichText text={rest} linkClassName={LINK} /></span></li>;
        })}</ol>
      </div>
    </section>
  );
}

// A second thing to play with, inside the page
function More({ more }) {
  const { Block, id = "more" } = more;
  return (
    <section className="sx-section sx-more" aria-labelledby={`sx-${id}-title`}>
      <div className="sx-head is-center" data-reveal>
        <p className="sx-kicker" aria-hidden="true"><Sparkles />{more.tag}</p>
        <h2 id={`sx-${id}-title`}>{more.title}</h2>
        <p className="sx-lead">{more.text}</p>
      </div>
      {/* The shelf and the cards reveal one by one, by themselves */}
      {more.list ? <Block /> : <div data-reveal><Block /></div>}
    </section>
  );
}

function Steps({ section, look: { tag = "In the class", icons = STEP_ICONS } = {} }) {
  return (
    <section className="sx-section">
      <Heading tag={tag}>{section.heading}</Heading>
      <ol className="sx-steps">
        {section.paragraphs.map((text, n) => {
          const Icon = icons[n] || Lightbulb;
          return (
            <li key={n} data-reveal style={{ "--rd": `${n * 0.12}s` }}>
              <div className="sx-card" data-tilt>
                <span className="sx-step-top" aria-hidden="true"><Icon /><b>0{n + 1}</b></span>
                <p><RichText text={text} linkClassName={LINK} /></p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Spotlight({ section }) {
  return (
    <section className="sx-section">
      <div className="sx-spot" data-reveal>
        <span className="sx-spot-icon" aria-hidden="true"><Rocket /></span>
        <div>
          <h2>{section.heading}</h2>
          {section.paragraphs?.map((text, n) => <p key={n}><RichText text={text} linkClassName={LINK} /></p>)}
        </div>
      </div>
    </section>
  );
}

function Plans({ section }) {
  return (
    <section className="sx-section">
      <Heading tag="Plans">{section.heading}</Heading>
      {section.paragraphs?.map((text, n) => <p key={n} className="sx-lead" data-reveal><RichText text={text} linkClassName={LINK} /></p>)}
      <ul className="sx-plans">
        {section.list.map((item, n) => {
          const [label, text] = splitLabel(item);
          const [, name, extra] = (label || "").match(/^(.*?)\s*(?:\((.*)\))?$/) || [];
          return (
            <li key={item} className={`is-${METALS[n] || METALS[0]}`} data-reveal style={{ "--rd": `${n * 0.1}s` }}>
              <div className="sx-card" data-tilt>
                <span className="sx-medal" aria-hidden="true" />
                {label ? <h3>{name}{extra && <small>{extra}</small>}</h3> : null}
                <p><RichText text={capital(text)} linkClassName={LINK} /></p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Questions({ faqs }) {
  return (
    <section className="sx-section">
      <Heading tag="Questions">Questions parents ask</Heading>
      <div className="sx-faqs">
        {faqs.map((faq, n) => (
          <details key={faq.q} className="sx-faq" open={n === 0} data-reveal style={{ "--rd": `${n * 0.05}s` }}>
            <summary><h3>{faq.q}</h3><Plus aria-hidden="true" /></summary>
            <p><RichText text={faq.a} linkClassName={LINK} /></p>
          </details>
        ))}
      </div>
    </section>
  );
}

function Related({ paths }) {
  const pages = paths.filter((path) => LINK_PAGES[path]);
  if (!pages.length) return null;
  return (
    <section className="sx-section">
      <Heading tag="Keep exploring">Related pages</Heading>
      <ul className="sx-related">
        {pages.map((path, n) => (
          <li key={path} data-reveal style={{ "--rd": `${n * 0.06}s` }}>
            <Link to={path} className="sx-card" data-tilt>
              <b>{LINK_PAGES[path].linkLabel}</b>
              <span>{LINK_PAGES[path].description}</span>
              <ArrowRight aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Scroll reveals, the journey line filling up, cards tilting under the mouse, the hero's
// floating formulas following the mouse. Without script everything simply shows.
function useMotion(root) {
  useEffect(() => {
    const page = root.current;
    if (!page) return undefined;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const items = [...page.querySelectorAll("[data-reveal]")];
    const show = (el) => el.classList.add("is-in");
    let reveal = null;
    if (still || !("IntersectionObserver" in window)) items.forEach(show);
    else {
      reveal = new IntersectionObserver((entries) => entries.forEach((entry) => {
        if (entry.isIntersecting) { show(entry.target); reveal.unobserve(entry.target); }
      }), { rootMargin: "0px 0px -8% 0px" });
      items.forEach((el) => reveal.observe(el));
    }
    page.classList.add("is-ready");

    const paths = [...page.querySelectorAll(".sx-path")];
    let ticking = false;
    const fill = () => {
      ticking = false;
      for (const path of paths) {
        const r = path.getBoundingClientRect();
        const done = Math.min(1, Math.max(0, (window.innerHeight * 0.62 - r.top) / r.height));
        path.style.setProperty("--fill", done.toFixed(3));
      }
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(fill); } };
    fill();
    window.addEventListener("scroll", onScroll, { passive: true });

    const hero = page.querySelector(".sx-hero");
    let tilted = null;
    const onMove = (event) => {
      if (event.pointerType !== "mouse" || still) return;
      if (hero) {
        hero.style.setProperty("--px", ((event.clientX / window.innerWidth) * 2 - 1).toFixed(3));
        hero.style.setProperty("--py", ((event.clientY / window.innerHeight) * 2 - 1).toFixed(3));
      }
      const card = event.target.closest?.("[data-tilt]");
      if (tilted && tilted !== card) { tilted.style.removeProperty("--rx"); tilted.style.removeProperty("--ry"); }
      tilted = card;
      if (card) {
        const r = card.getBoundingClientRect();
        const x = (event.clientX - r.left) / r.width, y = (event.clientY - r.top) / r.height;
        card.style.setProperty("--rx", `${((0.5 - y) * 7).toFixed(2)}deg`);
        card.style.setProperty("--ry", `${((x - 0.5) * 9).toFixed(2)}deg`);
        card.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
        card.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
      }
    };
    page.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      reveal?.disconnect();
      window.removeEventListener("scroll", onScroll);
      page.removeEventListener("pointermove", onMove);
    };
  }, [root]);
}

// page: from SEO_PAGES. schema: its search data. updated: the date, written out.
export default function StemPage({ page, schema, updated }) {
  const look = STEM_LOOKS[page.path];
  const { Scene, Lab } = look;
  const root = useRef(null);
  useMotion(root);
  const word = page.linkLabel.replace(/( Home)? Tuition$/, "");
  const subject = /English|Hindi|Kannada/.test(word) ? word : word.toLowerCase(); // a language keeps its capital
  const photo = SUBJECT_PHOTOS[page.path];
  const more = [look.more || []].flat();
  const [first, ...rest] = page.h1.split(" ");

  return (
    <div className={`sx is-${look.id}`} ref={root}>
      <Seo title={page.title} description={page.description} path={page.path} image={photo && absoluteUrl(photo.src)} imageAlt={photo?.alt} schema={schema} />
      <SiteHeader city="Bangalore" />

      <main data-own-colors>
        <section className="sx-hero">
          <div className="sx-sky" aria-hidden="true" />
          <div className="sx-floor" aria-hidden="true" />
          <div className="sx-scene">
            <Scene className="sx-canvas" />
            <ul className="sx-chips" aria-hidden="true">
              {look.chips.map((chip, n) => <li key={chip} style={{ "--n": n }}>{chip}</li>)}
            </ul>
          </div>

          <div className="sx-hero-in">
            <nav aria-label="Breadcrumb" className="sx-crumbs">
              <ol>
                {page.crumbs.map((crumb, n) => (
                  <li key={crumb.path}>
                    {n === page.crumbs.length - 1
                      ? <span aria-current="page">{crumb.name}</span>
                      : <><Link to={crumb.path}>{crumb.name}</Link><ChevronRight aria-hidden="true" /></>}
                  </li>
                ))}
              </ol>
            </nav>
            <p className="sx-badge"><span aria-hidden="true" />{page.eyebrow}</p>
            <h1><span className="sx-shine">{first}</span> {rest.join(" ")}</h1>
            {page.intro.map((text, n) => <p key={n} className="sx-intro"><RichText text={text} linkClassName="sx-link" /></p>)}
            <div className="sx-buttons">
              <Link to="/parent-enquiry" className="sx-btn is-main" onClick={() => trackEvent("book_demo")}>Book a free demo <ArrowRight aria-hidden="true" /></Link>
              <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer" className="sx-btn" onClick={() => trackEvent("whatsapp_click")}><MessageCircle aria-hidden="true" />WhatsApp us</a>
            </div>
          </div>

          <dl className="sx-stats">
            {page.glance.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="sx-lab" aria-labelledby="sx-lab-title">
          <div className="sx-lab-in">
            <div className="sx-head is-center" data-reveal>
              <p className="sx-kicker" aria-hidden="true"><Sparkles />{look.lab.tag}</p>
              <h2 id="sx-lab-title">{look.lab.title}</h2>
              <p className="sx-lead">{look.lab.text}</p>
            </div>
            <div data-reveal><Lab /></div>
          </div>
        </section>

        <div className="sx-body">
          {page.sections.map((section, n) => {
            const kind = kindOf(section, photo);
            let part;
            if (kind === "plans") part = <Plans section={section} />;
            else if (kind === "boards") part = <Boards section={section} />;
            else if (kind === "covers") part = <Covers section={section} icons={look.icons} />;
            else if (kind === "choice") part = <Choice section={section} />;
            else if (kind === "taught") part = <Taught section={section} photo={photo} />;
            else if (kind === "branches") part = <Branches section={section} look={look.branches} />;
            else if (kind === "pitfalls") part = <Pitfalls section={section} />;
            else if (kind === "journey") part = <Journey section={section} />;
            else if (kind === "steps") part = <Steps section={section} look={look.steps} />;
            else part = <Spotlight section={section} />;
            return <Fragment key={section.heading}>{part}{more.filter((x) => (x.after || 0) === n).map((x) => <More key={x.title} more={x} />)}</Fragment>;
          })}
          {more.filter((x) => x.after === "end").map((x) => <More key={x.title} more={x} />)}
          {page.faqs.length > 0 && <Questions faqs={page.faqs} />}
          <Related paths={page.related} />
        </div>

        <section className="sx-end" aria-labelledby="sx-end-title">
          <div className="sx-end-box" data-reveal>
            <span className="sx-orb is-one" aria-hidden="true" />
            <span className="sx-orb is-two" aria-hidden="true" />
            <p className="sx-kicker" aria-hidden="true"><Sparkles />Start here</p>
            <h2 id="sx-end-title">Find the right {subject} tutor</h2>
            <ol className="sx-plan3">
              <li><b>1</b>Tell us the class, the board and your area</li>
              <li><b>2</b>See up to three tutor profiles</li>
              <li><b>3</b>Book a free demo class with the one you like</li>
            </ol>
            <div className="sx-buttons is-center">
              <Link to="/parent-enquiry" className="sx-btn is-main" onClick={() => trackEvent("book_demo")}>Book a free demo <ArrowRight aria-hidden="true" /></Link>
              <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer" className="sx-btn" onClick={() => trackEvent("whatsapp_click")}><MessageCircle aria-hidden="true" />WhatsApp us</a>
              <a href={`tel:${CONTACT.phones[0].tel}`} className="sx-btn" onClick={() => trackEvent("call_click")}><Phone aria-hidden="true" />{CONTACT.phones[0].label}</a>
            </div>
          </div>
          <p className="sx-updated">Last updated {updated}</p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
