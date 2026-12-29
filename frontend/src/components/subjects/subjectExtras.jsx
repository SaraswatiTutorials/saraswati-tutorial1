// The reading and doing parts of the English, Science, Social Science, Hindi, Kannada, Accounts, Economics and Business Studies pages: shelves of books
// that turn to face you, things to do on a Sunday, and question cards that flip over.
import { useState } from "react";
import { Banknote, Bird, BookOpenCheck, Bug, Building2, Castle, Cat, ClipboardList, Clock, CloudSun, Coins, Crown, Droplets, Eye, Feather, Flower2, Footprints, Gem, GlassWater, Hand, Handshake, HardHat, HeartPulse, Home, Landmark, Megaphone, Mountain, Network, Newspaper, NotebookPen, Package, PiggyBank, Rainbow, ReceiptText, Rocket, RotateCw, Scale, ScrollText, ShoppingBasket, Soup, Sparkles, Spool, Store, Sword, Ticket, TrainFront, TrendingDown, Umbrella, UsersRound, Utensils, WandSparkles, Waves, Wheat } from "lucide-react";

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

// en: what a Hindi or Kannada title means
const HINDI_BOOKS = [
  { title: "पंचतंत्र", en: "Panchatantra", by: "Traditionally Vishnu Sharma", classes: "Classes 1 to 4", Icon: Bird, cloth: ["#16a34a", "#052e16"], why: "Clever crows and foolish lions. Short stories, each with a lesson at the end." },
  { title: "अकबर-बीरबल", en: "Akbar and Birbal", by: "Folk tales", classes: "Classes 2 to 5", Icon: Crown, cloth: ["#d97706", "#451a03"], why: "One question from the king, one witty answer. Easy to read aloud in two voices." },
  { title: "तोत्तो-चान", en: "Totto-chan, in Hindi", by: "Tetsuko Kuroyanagi", classes: "Classes 5 to 7", Icon: TrainFront, cloth: ["#db2777", "#500724"], why: "A little girl and a school inside old train coaches. Simple, warm sentences." },
  { title: "ईदगाह", en: "Idgah", by: "Premchand", classes: "Classes 5 to 8", Icon: Utensils, cloth: ["#0d9488", "#042f2e"], why: "Hamid has three paise at the fair, and buys his grandmother a pair of tongs." },
  { title: "झाँसी की रानी", en: "The Queen of Jhansi, a poem", by: "Subhadra Kumari Chauhan", classes: "Classes 6 to 8", Icon: Sword, cloth: ["#e11d48", "#4c0519"], why: "A poem that marches. Learn one verse by heart and the rhythm teaches the matras." },
  { title: "गिल्लू", en: "Gillu", by: "Mahadevi Verma", classes: "Classes 6 to 9", Icon: Feather, cloth: ["#ca8a04", "#422006"], why: "The true story of a squirrel the writer saved. Lovely, gentle describing words." },
  { title: "दो बैलों की कथा", en: "The Story of Two Bullocks", by: "Premchand", classes: "Classes 8 to 10", Icon: Home, cloth: ["#2563eb", "#172554"], why: "Heera and Moti want to be free. A story about friendship, and about more than bullocks." },
  { title: "रश्मिरथी", en: "Rashmirathi", by: "Ramdhari Singh Dinkar", classes: "Classes 9 and 10", Icon: Sparkles, cloth: ["#7c3aed", "#2e1065"], why: "Karna’s story in verse. Read it aloud and the difficult words begin to make sense." },
];

const KANNADA_BOOKS = [
  { title: "ತುತ್ತೂರಿ", en: "The Little Trumpet, rhymes", by: "G. P. Rajarathnam", classes: "Classes 1 to 3", Icon: Bird, cloth: ["#f97316", "#431407"], why: "Rhymes most Kannada children grow up with. Short lines and strong beats, easy to say together." },
  { title: "ಗೋವಿನ ಹಾಡು", en: "The Song of the Cow", by: "Folk poem", classes: "Classes 2 to 5", Icon: Flower2, cloth: ["#16a34a", "#052e16"], why: "Punyakoti the cow gives her word to a hungry tiger, and keeps it. Best when it is sung." },
  { title: "ಪಂಚತಂತ್ರ", en: "Panchatantra", by: "Traditional tales", classes: "Classes 3 to 5", Icon: Cat, cloth: ["#ca8a04", "#422006"], why: "Your child may know the stories already, so the new Kannada words are easy to guess." },
  { title: "ಕಿಂದರಿ ಜೋಗಿ", en: "The Pied Piper, as a poem", by: "Kuvempu", classes: "Classes 4 to 7", Icon: WandSparkles, cloth: ["#7c3aed", "#2e1065"], why: "The rats of Bommanahalli and a man with a magic pipe. Fast, funny lines to read aloud." },
  { title: "ವಚನಗಳು", en: "Vachanas", by: "Basavanna, Akka Mahadevi and others", classes: "Classes 6 to 10", Icon: Feather, cloth: ["#0d9488", "#042f2e"], why: "Small poems from the 12th century, in words that are still clear today. Learn one by heart." },
  { title: "ಕರ್ವಾಲೊ", en: "Carvalho, a novel", by: "K. P. Poornachandra Tejaswi", classes: "Classes 8 to 10", Icon: Footprints, cloth: ["#2563eb", "#172554"], why: "A scientist, a farmer and a search for a flying lizard in the Western Ghats." },
  { title: "ಮಂಕುತಿಮ್ಮನ ಕಗ್ಗ", en: "Mankutimmana Kagga", by: "D. V. Gundappa", classes: "Classes 9 and 10", Icon: ScrollText, cloth: ["#e11d48", "#4c0519"], why: "Verses of four lines about how to live. One a week is enough, and enough to talk about." },
  { title: "ಚೋಮನ ದುಡಿ", en: "Choma’s Drum, a novel", by: "K. Shivaram Karanth", classes: "Classes 9 and 10", Icon: Home, cloth: ["#92400e", "#1c0a03"], why: "Choma wants a piece of land of his own to farm. A sad, powerful story about fairness." },
];

// lang: of the titles, when they are not in English
function Books({ books, label, lang }) {
  return (
    <ul className="sx-shelf" tabIndex={0} aria-label={label}>
      {books.map(({ title, en, by, classes, Icon, cloth, why }, n) => (
        <li key={title} data-reveal style={{ "--rd": `${(n % 4) * 0.08}s`, "--cloth": cloth[0], "--deep": cloth[1] }}>
          <div className="sx-book-stage" aria-hidden="true">
            <div className="sx-book"><span className="sx-book-back" /><span className="sx-book-pages" /><span className="sx-book-spine" />
              <span className="sx-book-front"><Icon /><b>{title}</b><small>{by}</small></span>
            </div>
          </div>
          <p className="sx-book-class">{classes}</p>
          <h3 lang={lang}>{title}</h3>
          {en && <p className="sx-book-en">{en}</p>}
          <p className="sx-book-by">{by}</p>
          <p>{why}</p>
        </li>
      ))}
    </ul>
  );
}

export const Shelf = () => <Books books={BOOKS} label="Eight books, class by class" />;
export const HindiShelf = () => <Books books={HINDI_BOOKS} label="Eight Hindi books and poems, class by class" lang="hi" />;
export const KannadaShelf = () => <Books books={KANNADA_BOOKS} label="Eight Kannada books and poems, class by class" lang="kn" />;

const TRIPS = [
  { title: "Vidhana Soudha", kind: "Civics", Icon: Landmark, tint: "#5eead4", need: "It is the home of Karnataka’s legislature: the Assembly and the Council.", todo: "Who is our MLA, and how is an MLA different from an MP?", why: "The state makes laws here on subjects such as police and farming. Parliament in Delhi makes them for the whole country." },
  { title: "Lalbagh Rock", kind: "Geography", Icon: Mountain, tint: "#fbbf24", need: "The hill in Lalbagh with Kempe Gowda’s watchtower on it is one single, very old rock.", todo: "How old is the ground under Bengaluru?", why: "This gneiss is about 3,000 million years old, among the oldest rock in India. The Deccan plateau stands on rock like this." },
  { title: "Bangalore Fort", kind: "History", Icon: Castle, tint: "#fb923c", need: "A small stone part of the old fort still stands near the City Market.", todo: "Who built it first, and who built it again in stone?", why: "Kempe Gowda’s mud fort of 1537 was rebuilt in stone under Hyder Ali. The British took it in 1791, in the third Mysore war." },
  { title: "KR Market at sunrise", kind: "Economics", Icon: ShoppingBasket, tint: "#f472b6", need: "Flowers and vegetables arrive from farms around the city before most of us wake up.", todo: "What did the farmer get for this, and what do we pay?", why: "Between the two prices are transport, loading, waste and the seller’s work. That is a supply chain, seen with your own eyes." },
];

const TRIALS = [
  { title: "Turmeric that turns red", kind: "Chemistry", Icon: Droplets, tint: "#fbbf24", need: "Turmeric, water, paper, soap", todo: "Paint a paper with turmeric paste and let it dry. Now draw on it with a wet bar of soap.", why: "Turmeric is an indicator. Soap is a base, and it turns yellow turmeric reddish brown. Lemon juice brings the yellow back." },
  { title: "A flower that drinks colour", kind: "Biology", Icon: Flower2, tint: "#f472b6", need: "A white flower, water, food colour", todo: "Cut the stem at a slant, stand it in strongly coloured water, and leave it overnight.", why: "Thin tubes called xylem carry water up the stem to the petals. The colour shows you the way it went." },
  { title: "A phone made of string", kind: "Physics", Icon: Spool, tint: "#60a5fa", need: "Two paper cups, about 5 metres of string", todo: "Join the two cups with the string through the bottoms. Pull it tight, and let one person whisper.", why: "Sound is a vibration, and it travels along the tight string. Let the string go loose and the voice is gone." },
  { title: "A rainbow on the wall", kind: "Physics", Icon: Rainbow, tint: "#a78bfa", need: "A glass of water, white paper, morning sun", todo: "Hold the glass in the sunlight near a window, above the paper. Tilt it slowly until the colours appear.", why: "Water bends each colour in sunlight by a slightly different angle, so white light opens out into seven colours." },
];

const TASKS = [
  { title: "Keep a cash book for a month", kind: "Cash book", Icon: NotebookPen, tint: "#5fe3b4", need: "A notebook and your pocket money", todo: "Money in on the left, money out on the right. Every Sunday, balance it, then count what is really in your purse.", why: "The book and the purse should agree. When they do not, you have a missing entry to hunt for, just like in the exam." },
  { title: "Tick off a bank statement", kind: "Bank reconciliation", Icon: Landmark, tint: "#8fb4ff", need: "One month’s statement, and a parent beside you", todo: "Write down what you think went in and out. Then tick each line of the statement against your list.", why: "What is left without a tick is the reconciliation: bank charges, interest, a payment that has not cleared yet." },
  { title: "Value the kitchen shelf", kind: "Closing stock", Icon: ClipboardList, tint: "#f5c451", need: "Ten packets, and their bills if you have them", todo: "List each one with what it cost. Then ask what you could sell it for today, and write the lower of the two.", why: "This is how a shop values its stock: at cost or net realisable value, whichever is lower." },
  { title: "Open a real annual report", kind: "Company accounts", Icon: Building2, tint: "#ff8a75", need: "The website of any listed company you know", todo: "Download the annual report and find the balance sheet. Check that total assets equal total equity and liabilities.", why: "It is the same equation as your textbook, only with crores in it. Then find the cash flow statement in the same report." },
];

const ECONOMICS_TASKS = [
  { title: "Follow one tomato", kind: "Supply and demand", Icon: ShoppingBasket, tint: "#ffa24d", need: "A notebook, and the same vegetable shop each week", todo: "Write down the price of a kilo of tomatoes every Sunday for two months. When it jumps, ask the seller why.", why: "Rain, transport, festivals: each answer is a curve that moved. Decide whether it was supply or demand." },
  { title: "Make your own price index", kind: "Index numbers", Icon: ReceiptText, tint: "#d4f25a", need: "One old grocery bill and one new one", todo: "Pick ten things that are on both bills. Add up what the same basket cost then, and what it costs now.", why: "New total ÷ old total × 100 is a simple index number. If it says 118, your basket costs 18% more." },
  { title: "Because, therefore", kind: "Long answers", Icon: Newspaper, tint: "#6fc3ff", need: "One headline about prices, jobs or the budget", todo: "Explain it in three sentences. Each one must have the word “because” or “therefore” in it.", why: "This is exactly what a long answer needs: a chain of reasons, not a list of facts." },
  { title: "Ask about life before 1991", kind: "Indian economic development", Icon: UsersRound, tint: "#ff9bbe", need: "A grandparent, or a neighbour of that age", todo: "Ask how long they waited for a telephone or a scooter, and how many brands of car they could choose from.", why: "Licences, few choices and long waits: that is the economy the 1991 reforms set out to change." },
];

const BUSINESS_TASKS = [
  { title: "Interview a shopkeeper", kind: "Forms of business", Icon: Store, tint: "#ff7d55", need: "A shop where they know you, at a quiet hour", todo: "Ask who owns it, who decides the prices, and what happens on a day when the owner is ill.", why: "In ten minutes you hear the good and the hard side of being a sole proprietor, in the owner’s own words." },
  { title: "Read a packet like a lawyer", kind: "Consumer protection", Icon: Package, tint: "#7cc8ff", need: "Three packets from the kitchen", todo: "Find the price, the date, the weight, the maker’s address and a mark such as FSSAI, AGMARK or ISI on each.", why: "Labelling and consumer rights are in the syllabus. You have been holding them at breakfast every day." },
  { title: "Draw your school as a company", kind: "Organising", Icon: Network, tint: "#ffd166", need: "A sheet of paper", todo: "Put the principal at the top. Draw a line to each person who reports to them, and go on down to the class monitor.", why: "You have just drawn an organisation structure. Now find the scalar chain, and one manager’s span." },
  { title: "Take apart one advertisement", kind: "The marketing mix", Icon: Megaphone, tint: "#7fe3b0", need: "Any advertisement you saw today", todo: "Write one line for each P: what is the product, the price, the place to buy it, and the promise it makes?", why: "If one P is missing from the advertisement, ask why. That question is worth more than the definition." },
];

function Doing({ list, labels }) {
  return (
    <ol className="sx-trials">
      {list.map(({ title, kind, Icon, tint, need, todo, why }, n) => (
        <li key={title} data-reveal style={{ "--rd": `${(n % 2) * 0.1}s`, "--tint": tint }}>
          <div className="sx-card" data-tilt>
            <span className="sx-trial-icon" aria-hidden="true"><Icon /></span>
            <p className="sx-trial-kind">{kind}</p>
            <h3>{title}</h3>
            <dl>
              <div><dt>{labels[0]}</dt><dd>{need}</dd></div>
              <div><dt>{labels[1]}</dt><dd>{todo}</dd></div>
              <div className="is-why"><dt>{labels[2]}</dt><dd>{why}</dd></div>
            </dl>
          </div>
        </li>
      ))}
    </ol>
  );
}

export const Trials = () => <Doing list={TRIALS} labels={["You need", "Do this", "Why it works"]} />;
export const AccountsTasks = () => <Doing list={TASKS} labels={["You need", "Do this", "What it teaches"]} />;
export const EconomicsTasks = () => <Doing list={ECONOMICS_TASKS} labels={["You need", "Do this", "What it teaches"]} />;
export const BusinessTasks = () => <Doing list={BUSINESS_TASKS} labels={["You need", "Do this", "What it teaches"]} />;
export const Trips = () => <Doing list={TRIPS} labels={["What you will see", "Ask on the way", "What it teaches"]} />;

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

const SOCIAL_CARDS = [
  { tag: "Geography", Icon: Waves, q: "Why do most rivers of the Deccan flow east?", a: "The land tilts that way", more: "The Western Ghats are high and the plateau slopes down to the east. The Narmada and the Tapi are the big exceptions: they run west." },
  { tag: "Civics", Icon: Hand, q: "Where does the ink on a voter’s finger come from?", a: "Mysuru", more: "Mysore Paints and Varnish, owned by the Karnataka government, has made it for India’s elections since the 1960s." },
  { tag: "Geography", Icon: Clock, q: "The sun rises in Arunachal long before it does in Gujarat. How big is the gap?", a: "About two hours", more: "Yet every clock in India shows the same time. It is set by the 82½° E line, which passes near Prayagraj." },
  { tag: "History", Icon: ScrollText, q: "Which river gave India its name?", a: "The Sindhu", more: "The Persians said Hindu, the Greeks said Indos, and from there came India. In English the river is the Indus." },
  { tag: "Civics", Icon: Scale, q: "Which country has the longest written constitution?", a: "India", more: "It was written in a little under three years, and came into force on 26 January 1950." },
  { tag: "Economics", Icon: PiggyBank, q: "A ₹500 note is only paper. Why does everyone accept it?", a: "Because of a promise", more: "The Reserve Bank’s promise is printed on the note, and the law says it must be accepted. Money works on trust." },
];
// Idioms: what the words say, then what they mean
const IDIOM_CARDS = [
  { tag: "नौ दो ग्यारह होना", Icon: Footprints, q: "“To become nine, two, eleven.” What did the thief do?", a: "He ran away", more: "चोर पुलिस को देखकर नौ दो ग्यारह हो गया। The thief saw the police and ran." },
  { tag: "दाल में कुछ काला होना", Icon: Soup, q: "“There is something black in the dal.” What does it mean?", a: "Something is not right", more: "वह बहुत चुप है, दाल में कुछ काला है। He is too quiet. Something is going on." },
  { tag: "पेट में चूहे कूदना", Icon: Utensils, q: "“Mice are jumping in my stomach.” How do I feel?", a: "Very hungry", more: "जल्दी खाना दो, पेट में चूहे कूद रहे हैं। Bring the food soon, I am starving." },
  { tag: "आँखों का तारा", Icon: Eye, q: "“The star of my eyes.” Who is that?", a: "Someone very dear", more: "राजू अपनी माँ की आँखों का तारा है। Raju is the apple of his mother’s eye." },
  { tag: "ऊँट के मुँह में जीरा", Icon: Sparkles, q: "“A cumin seed in a camel’s mouth.” How much is that?", a: "Far too little", more: "पहलवान के लिए एक रोटी ऊँट के मुँह में जीरा है। One roti is nothing for a wrestler." },
  { tag: "घी के दीये जलाना", Icon: Flower2, q: "“To light lamps of ghee.” What has happened?", a: "Great happiness", more: "बेटी के पास होने पर घर में घी के दीये जले। The daughter passed, and the whole house celebrated." },
];
// Kannada proverbs: what the words say, then what they mean
const PROVERB_CARDS = [
  { tag: "ಕೈ ಕೆಸರಾದರೆ ಬಾಯಿ ಮೊಸರು", Icon: Hand, q: "“If the hand has mud, the mouth has curd.” What should you do?", a: "Work hard, and eat well", more: "Kai kesaraadare baayi mosaru. The mud is from the field. Those who are not afraid of work are the ones who enjoy the meal." },
  { tag: "ಹನಿ ಹನಿ ಕೂಡಿದರೆ ಹಳ್ಳ", Icon: Droplets, q: "“Drop joins drop, and there is a stream.” What is it about?", a: "Small things add up", more: "Hani hani koodidare halla. Ten minutes of reading a day is a whole book by the end of term." },
  { tag: "ಹಾಸಿಗೆ ಇದ್ದಷ್ಟು ಕಾಲು ಚಾಚು", Icon: Footprints, q: "“Stretch your legs only as far as your mat.” Why?", a: "Spend only what you have", more: "Haasige iddashtu kaalu chaachu. Beyond the mat, the floor is cold." },
  { tag: "ಮಾತು ಬೆಳ್ಳಿ, ಮೌನ ಬಂಗಾರ", Icon: Sparkles, q: "“Talk is silver.” Then what is gold?", a: "Silence", more: "Maatu belli, mauna bangaara. Good words are worth a lot. Knowing when to stop is worth more." },
  { tag: "ಗಿಡವಾಗಿ ಬಗ್ಗದ್ದು ಮರವಾಗಿ ಬಗ್ಗೀತೇ?", Icon: Flower2, q: "“If it did not bend as a sapling, will it bend as a tree?” Who is the tree?", a: "All of us", more: "Gidavaagi baggaddu maravaagi baggeete? Good habits are easiest to learn when you are young." },
  { tag: "ಕುಂಬಳಕಾಯಿ ಕಳ್ಳ ಅಂದರೆ ಹೆಗಲು ಮುಟ್ಟಿ ನೋಡಿಕೊಂಡ", Icon: Eye, q: "Someone shouted “Pumpkin thief!” and one man touched his shoulder. Why?", a: "He was the thief", more: "Kumbalakaayi kalla andare hegalu mutti nodikonda. A guilty person gives himself away." },
];
const ACCOUNTS_CARDS = [
  { tag: "The bank", Icon: Landmark, q: "You deposit cash and the bank’s message says “credited”. In your own books, is the bank account debited or credited?", a: "Debited", more: "The bank writes from its own side: it now owes you money. In your books, the bank balance is an asset, and it went up." },
  { tag: "Capital", Icon: Handshake, q: "The owner put the money in. So why does capital stand with the liabilities?", a: "Because the business owes it to the owner", more: "In accounts, the owner and the business are two separate people. That is the business entity concept." },
  { tag: "Profit", Icon: Coins, q: "A shop made a profit of ₹1 lakh. Must it have ₹1 lakh more in cash?", a: "No", more: "It may have sold on credit, bought new stock or paid back a loan. That is why Class 12 has a cash flow statement." },
  { tag: "Trial balance", Icon: BookOpenCheck, q: "The trial balance tallies. Does that prove there are no mistakes?", a: "No", more: "An entry left out completely, or a debit posted to the wrong account, leaves both totals equal. It only proves that debits equal credits." },
  { tag: "Depreciation", Icon: TrendingDown, q: "A ₹50,000 machine will last five years and be worth nothing after that. What is one year’s expense?", a: "₹10,000", more: "By the straight line method, the cost is shared equally over the years that use the machine." },
  { tag: "History", Icon: ScrollText, q: "How old is the first printed book to explain double entry?", a: "It came out in 1494", more: "Luca Pacioli printed it in Venice. He was a friar and a maths teacher, and a friend of Leonardo da Vinci. He described what merchants already did." },
];
const ECONOMICS_CARDS = [
  { tag: "Marginal utility", Icon: Gem, q: "We cannot live without water, and we can live without diamonds. So why is water so cheap?", a: "Because there is so much of it", more: "Price follows the last unit, not the first. One more glass of water adds very little. One more diamond adds a lot." },
  { tag: "Opportunity cost", Icon: Ticket, q: "A friend gives you a free ticket to a concert on the night before your exam. Is it free?", a: "No", more: "It costs you the evening of revision. What you give up is the opportunity cost, even when no money changes hands." },
  { tag: "Money", Icon: Banknote, q: "Why not print more notes and make everybody rich?", a: "Prices would rise", more: "The number of mangoes, buses and houses stays the same. More money chasing the same goods only makes them dearer." },
  { tag: "National income", Icon: Soup, q: "A cook’s salary is counted in GDP. Is the dinner your father cooks at home counted too?", a: "No", more: "Nobody pays for it, so it is left out. That is one reason GDP is not a full measure of how well people live." },
  { tag: "Giffen goods", Icon: Wheat, q: "Can people buy more of something because its price went up?", a: "In rare cases, yes", more: "If rice gets dearer, a very poor family may give up vegetables and fill up on even more rice. This is called a Giffen good." },
  { tag: "Utility", Icon: Sparkles, q: "The first laddoo is wonderful. What about the sixth?", a: "Each one gives you less", more: "This is the law of diminishing marginal utility. At some point one more laddoo makes you feel worse: its marginal utility is negative." },
];
const BUSINESS_CARDS = [
  { tag: "Company", Icon: Building2, q: "It has no body and no birthday cake. Can a company own land and be taken to court?", a: "Yes, both", more: "In law a company is an artificial person, separate from its owners. It even goes on living when all its first owners are gone." },
  { tag: "History", Icon: Landmark, q: "Where did the brokers of Asia’s oldest stock exchange first meet?", a: "Under banyan trees in Mumbai", more: "They formed an association in 1875. Today it is the BSE, and buying a share takes less than a second." },
  { tag: "Taylor", Icon: HardHat, q: "What did F. W. Taylor study to make steelworkers faster?", a: "Their shovels", more: "He tried different loads and found that about 21 pounds a scoop, near 9.5 kg, moved the most in a day. That is scientific management." },
  { tag: "Fayol", Icon: Mountain, q: "Was Henri Fayol, the father of general management, a professor?", a: "No, a mining engineer", more: "He ran a large French mining and steel company for years. His 14 principles came out of that work." },
  { tag: "Marketing", Icon: Megaphone, q: "Is marketing just another word for advertising?", a: "No, advertising is one small part", more: "Marketing begins before the product exists, by asking what people need. It goes on after the sale, with service and complaints." },
  { tag: "Management", Icon: HeartPulse, q: "A charity hospital makes no profit. Does it need management?", a: "As much as any company", more: "It has goals, people and money to use well. Textbooks say management is pervasive: it is needed in every organisation." },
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
export const SocialCards = () => <Flips cards={SOCIAL_CARDS} />;
export const IdiomCards = () => <Flips cards={IDIOM_CARDS} />;
export const ProverbCards = () => <Flips cards={PROVERB_CARDS} />;
export const AccountsCards = () => <Flips cards={ACCOUNTS_CARDS} />;
export const BusinessCards = () => <Flips cards={BUSINESS_CARDS} />;
export const EconomicsCards = () => <Flips cards={ECONOMICS_CARDS} />;
