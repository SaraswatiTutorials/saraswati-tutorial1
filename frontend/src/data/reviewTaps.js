// The review page (/review, /r/<name>): what a person can tap, and the review cards made from it.
//
// Keep it within Google's review rules: nothing is tapped for them, a card says only what they
// tapped, the complaints stand beside the praise, and every card includes their complaints.
//
// A choice: [button, who it is about, how it ends "The tutor ...", short name for a list]
const TUTOR = [
  ["Explains clearly", "tutor", "explains concepts clearly", "clear explanations"],
  ["Patient", "tutor", "is patient", "patience"],
  ["Comes on time", "tutor", "comes on time", "punctuality"],
  ["Friendly", "tutor", "is friendly and polite", "a friendly tutor"],
  ["Well prepared", "tutor", "comes well prepared", "good preparation"],
  ["Knows the subject well", "tutor", "knows the subject well", "subject knowledge"],
  ["Gives practice work", "tutor", "gives regular practice work", "regular practice"],
  ["Makes it interesting", "tutor", "makes the subject interesting", "interesting classes"],
  ["Helps before exams", "tutor", "helps a lot before exams", "exam preparation"],
];
const TUTOR_BETTER = [
  ["Goes too fast", "tutor", "goes too fast"], ["Comes late", "tutor", "comes late"],
  ["Hard to understand", "tutor", "is hard to understand"],
];
const RECOMMEND = ["Would recommend", "end", "would recommend Saraswati Tutorials"];
const NOT_RECOMMEND = ["Would not recommend", "end", "would not recommend Saraswati Tutorials"];

export const CLASSES = ["LKG", "UKG", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
export const SUBJECTS = ["All subjects", "Maths", "Science", "English", "Social Science", "Hindi", "Kannada", "Physics", "Chemistry", "Biology", "Computer Science", "Accountancy", "Economics"];

// The areas on our Bangalore map (components/about/serviceAreas.js)
export const AREAS = ["Marathahalli", "Whitefield", "Bellandur", "Sarjapur Road", "HSR Layout", "Koramangala", "Indiranagar", "Jayanagar", "Electronic City", "Yelahanka", "JP Nagar", "BTM Layout", "Hebbal", "Malleshwaram", "Bannerghatta Road", "Kanakapura Road", "Vijayanagar", "Other parts of Bangalore"];

export const PEOPLE = [
  {
    key: "parent", label: "Parent", names: { tutor: "the tutor", self: "my child", team: "the team" }, end: "We",
    intro: "We take tuition through Saraswati Tutorials.", like: "What we like about Saraswati Tutorials", so: "Our experience with Saraswati Tutorials", from: "From our experience with Saraswati Tutorials",
    good: [
      ...TUTOR,
      ["Marks improved", "self", "has improved in marks", "better marks"], ["More confident", "self", "is more confident", "more confidence"],
      ["Enjoys the classes", "self", "enjoys the classes", "enjoyable classes"], ["Doubts get cleared", "self", "gets doubts cleared", "doubts cleared"], ["Studies more regularly", "self", "studies more regularly", "regular study"],
      ["Found a tutor quickly", "team", "found us a tutor quickly", "finding a tutor quickly"], ["Helpful team", "team", "is helpful", "a helpful team"],
      ["Keeps us updated", "team", "keeps us updated", "regular updates"], ["Fair fees", "team", "charges fair fees", "fair fees"],
      RECOMMEND,
    ],
    better: [
      ...TUTOR_BETTER, ["No improvement yet", "self", "has not improved yet"],
      ["Slow to reply", "team", "is slow to reply"], ["Took long to find a tutor", "team", "took long to find a tutor"], ["High fees", "team", "charges high fees"], NOT_RECOMMEND,
    ],
  },
  {
    key: "student", label: "Student", names: { tutor: "my tutor", self: "I", team: "the team" }, end: "I",
    intro: "I study with a tutor from Saraswati Tutorials.", like: "What I like about Saraswati Tutorials", so: "My experience with Saraswati Tutorials", from: "From my experience with Saraswati Tutorials",
    good: [
      ...TUTOR,
      ["My marks improved", "self", "got better marks", "better marks"], ["I feel more confident", "self", "feel more confident", "more confidence"],
      ["I enjoy the classes", "self", "enjoy the classes", "enjoyable classes"], ["My doubts get cleared", "self", "get my doubts cleared", "doubts cleared"],
      ["I study more regularly", "self", "study more regularly", "regular study"], ["Easy to ask questions", "self", "find it easy to ask questions", "being able to ask questions"],
      RECOMMEND,
    ],
    better: [...TUTOR_BETTER, ["No improvement yet", "self", "have not improved yet"], ["Too much homework", "tutor", "gives too much homework"], NOT_RECOMMEND],
  },
  {
    key: "teacher", label: "Tutor", names: { team: "the team", self: "I" }, end: "I",
    intro: "I teach through Saraswati Tutorials.", like: "What I like about Saraswati Tutorials", so: "My experience with Saraswati Tutorials", from: "From my experience with Saraswati Tutorials",
    good: [
      ["Clear class details", "team", "gives clear details about each class", "clear class details"], ["Suitable students", "team", "matches me with suitable students", "suitable students"],
      ["Replies quickly", "team", "replies quickly", "quick replies"], ["Pays on time", "team", "pays on time", "payment on time"],
      ["Helpful team", "team", "is helpful", "a helpful team"], ["Easy to join", "self", "found it easy to join", "easy joining"],
      ["Regular classes", "self", "get regular classes", "regular classes"], ["I enjoy teaching here", "self", "enjoy teaching here", "enjoyable teaching"],
      ["Students near me", "self", "get students near my home", "students nearby"], ["Good support", "team", "gives good support", "good support"], ["Respectful team", "team", "is respectful", "a respectful team"],
      RECOMMEND,
    ],
    better: [
      ["Few classes", "self", "get few classes"], ["Slow to reply", "team", "is slow to reply"], ["Pays late", "team", "pays late"], ["Students too far", "self", "get students who live too far away"],
      ["Unclear class details", "team", "gives unclear class details"], NOT_RECOMMEND,
    ],
  },
];

const list = (items) => (items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : items[0] || "");
// "I" stays a capital letter
const lower = (text) => (text.startsWith("I ") ? text : text.charAt(0).toLowerCase() + text.slice(1));
const upper = (text) => text.charAt(0).toUpperCase() + text.slice(1);

// "Class 8", "Classes 8 and 9", "LKG and Class 1"
const classText = (classes) => {
  const numbers = classes.filter((c) => /^\d/.test(c));
  return list([...classes.filter((c) => !/^\d/.test(c)), ...(numbers.length ? [`${numbers.length > 1 ? "Classes" : "Class"} ${list(numbers)}`] : [])]);
};

// The opening sentence with the class, subjects and area, and the same as an ending for "Saraswati Tutorials"
function withDetails(person, { classes = [], subjects = [], areas = [] }) {
  const cls = classText(CLASSES.filter((c) => classes.includes(c)));
  const area = list(AREAS.filter((a) => areas.includes(a))).replace(/^Other parts of /, "").replace("Other parts", "other parts");
  const where = area && ` in ${area}`;
  const all = subjects.includes(SUBJECTS[0]);
  const sub = all ? "all subjects" : list(SUBJECTS.filter((s) => subjects.includes(s)));
  let what = [cls, sub].filter(Boolean).join(" "); // "Class 8 Maths and Science"
  if (cls && all) what = classes.length > 1 ? `all subjects in ${cls}` : `all ${cls} subjects`;
  if (!what && !where) return { intro: person.intro, about: "" };
  const about = `${what && ` for ${what}`}${where}`;
  if (person.key === "parent") return { intro: `We take tuition${about} through Saraswati Tutorials.`, about };
  if (person.key === "student") {
    return { intro: `I ${cls && !sub ? `am in ${cls} and study` : `study${what && ` ${what}`}`}${where} with a tutor from Saraswati Tutorials.`, about };
  }
  return { intro: `I teach${what && ` ${what}`}${where} through Saraswati Tutorials.`, about: ` as a tutor${about}` };
}

/**
 * person: one of PEOPLE; tapped: the buttons' texts; details: { classes, subjects, areas }.
 * Returns [{ key, title, text }]. The details alone are not a review, so they make no cards.
 */
export function tapCards(person, tapped, details = {}) {
  const { intro, about } = withDetails(person, details);
  const has = ([label]) => tapped.includes(label);
  const good = person.good.filter(has);
  const better = person.better.filter(has);
  // ["The tutor is patient and comes on time.", "My child is more confident."]
  const sentences = (choices, order) => order.map((who) => {
    const says = choices.filter((c) => c[1] === who).map((c) => c[2]);
    return says.length ? `${upper(person.names[who])} ${list(says)}.` : "";
  }).filter(Boolean);
  const order = ["tutor", "self", "team"].filter((who) => person.names[who]);
  const ending = [...good, ...better].filter((c) => c[1] === "end").map((c) => `${person.end} ${c[2]}.`).join(" ");
  const complaints = sentences(better, order).join(" ");
  const but = complaints && `What could be better: ${lower(complaints)}`;
  const praise = sentences(good, order);
  const short = good.filter((c) => c[3]).map((c) => c[3]);
  const card = (key, title, ...parts) => ({ key, title, text: parts.flat().filter(Boolean).join(" ") });

  if (!good.length && !better.length) return [];
  const cards = [card("full", "Full review", intro, praise, but, ending)];
  if (short.length) {
    cards.push(card("like", "In short", `${person.like}${about}: ${list(short)}.`, but, ending));
    if (praise.length > 1) cards.push(card("turned", "Another way", sentences(good, [...order].reverse()), intro, but, ending));
    cards.push(card("so", "My experience", `${person.so}${about} so far: ${list([...short].reverse())}.`, but, ending));
    cards.push(card("from", "From experience", `${person.from}${about}, ${lower(praise[0])}`, praise.slice(1), but, ending));
    if (short.length > 1) {
      const points = [`Saraswati Tutorials${about}`, ...short.map((s) => `- ${upper(s)}`)].join("\n");
      cards.push({ key: "points", title: "Point by point", text: [points, [but, ending].filter(Boolean).join(" ")].filter(Boolean).join("\n") });
    }
    if (praise.length > 1) {
      for (const [who, title] of [["tutor", "About the tutor"], ["self", person.key === "parent" ? "About my child" : "About me"], ["team", "About the team"]]) {
        const own = person.names[who] ? sentences(good, [who]) : [];
        if (own.length) cards.push(card(who, title, intro, own, but));
      }
    }
  } else if (better.some((c) => c[1] !== "end")) {
    cards.push(card("better", "In short", `Saraswati Tutorials${about}.`, but, ending));
  }
  return cards;
}
