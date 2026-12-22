// The words and choices of the home page. Fees come from the fee engine (./fees.js), so they
// are always the same as on the enquiry form. [text](/path) becomes a link.
import { TNC_CONFIG } from "../data/tncConfig";
import { feeFrom, rupees } from "./fees";

const DEMO_HOURS = TNC_CONFIG.demoDurationHours === 1 ? "an hour" : `${TNC_CONFIG.demoDurationHours} hours`;
const FEE = { primary: rupees(feeFrom("3")), class10: rupees(feeFrom("10")), class12: rupees(feeFrom("12")) };

// ─── The choices ─────────────────────────────────────────────────────────────

// value: what the fee engine and the enquiry form read
export const DEGREE = "Degree Courses";
export const CLASSES = [...Array.from({ length: 12 }, (_, n) => String(n + 1)), DEGREE];
export const classLabel = (value) => (value === DEGREE ? "Degree" : `Class ${value}`);

export const BOARDS = [
  { value: "CBSE", label: "CBSE" },
  { value: "ICSE", label: "ICSE" },
  { value: "StateBoard", label: "State" },
  { value: "IGCSE", label: "IGCSE" },
  { value: "IB", label: "IB" },
  { value: "NIOS", label: "NIOS" },
];

const ALL = "all subjects";
const PRIMARY = [ALL, "Maths", "English", "Science", "Hindi", "Kannada"];
const MIDDLE = [ALL, "Maths", "Science", "Physics", "Chemistry", "Biology", "English", "Social Science", "Hindi", "Kannada", "Computers"];
const SENIOR = ["Maths", "Physics", "Chemistry", "Biology", "English", "Accounts", "Economics", "Business Studies", "Computers"];
const COLLEGE = ["my subjects", "Maths", "Physics", "Accounts", "Economics", "Programming"];
export function subjectsFor(value) {
  if (value === DEGREE) return COLLEGE;
  if (Number(value) <= 5) return PRIMARY;
  return Number(value) <= 10 ? MIDDLE : SENIOR;
}

// Areas with a page of their own, then the others we also teach in
export const AREAS = [
  { name: "Marathahalli", to: "/home-tuition-marathahalli" },
  { name: "Whitefield", to: "/home-tuition-whitefield" },
  { name: "Bellandur", to: "/home-tuition-bellandur" },
  { name: "Sarjapur Road", to: "/home-tuition-sarjapur-road" },
  { name: "HSR Layout", to: "/home-tuition-hsr-layout" },
  { name: "Koramangala", to: "/home-tuition-koramangala" },
  { name: "Indiranagar", to: "/home-tuition-indiranagar" },
  { name: "Jayanagar", to: "/home-tuition-jayanagar" },
  { name: "Electronic City", to: "/home-tuition-electronic-city" },
  { name: "Yelahanka", to: "/home-tuition-yelahanka" },
];
// The areas on the home page's map box, by side of the city. The ones without a page of their
// own open the areas page.
const BY_NAME = Object.fromEntries(AREAS.map((area) => [area.name, area]));
export const MAP_ZONES = [
  { side: "East", areas: ["Marathahalli", "Whitefield", "Indiranagar", "Sarjapur Road"] },
  { side: "West", areas: ["Malleshwaram", "Vijayanagar"] },
  { side: "North", areas: ["Hebbal", "Yelahanka"] },
  { side: "South", areas: ["Koramangala", "BTM Layout", "Banashankari", "Electronic City"] },
].map((zone) => ({ ...zone, areas: zone.areas.map((name) => BY_NAME[name] || { name, to: "/areas-we-serve" }) }));
export const MORE_AREAS = ["Bellandur", "HSR Layout", "Jayanagar", "JP Nagar", "Bannerghatta Road"];
export const ANY_AREA = "Bangalore";

// ─── The sections ────────────────────────────────────────────────────────────

// Our own numbers. count: counts up when the page opens.
export const NUMBERS = [
  { count: 10623, after: "+", text: "parents trust us" },
  { count: 3200, after: "+", text: "verified tutors" },
  { count: 35, after: "+", text: "subjects" },
  { count: 6, after: "", text: "boards" },
];

// How it works, as the visitors' register at the gate. stamp: a rubber stamp on the line.
export const VISITS = [
  { who: "You", what: "Tell us the class, board, subjects, your area and the times that suit you." },
  { who: "Our team", what: "We send up to three tutors who teach that subject and board, and can reach your home." },
  { who: "The tutor", what: `Comes for a demo class of ${DEMO_HOURS}. You sit in and watch.`, stamp: "First demo free" },
  { who: "You", what: `Happy with the demo? Confirm within ${TNC_CONFIG.tutorReservationHours} hours, and the tutor's time is kept for your child.` },
  { who: "The tutor", what: "Comes 3 or 5 days a week. You see every class and its topics in the Parents Portal.", stamp: "Every class" },
];
export const GATE_RULES = [
  "Background-verified before the first class",
  "Profile read by our team before you see it",
  "Signed a tutor agreement with us",
];

// One card for each subject, linking to the subject's own page
export const SUBJECTS = [
  { name: "Maths", text: "Algebra, geometry, calculus", to: "/maths-home-tuition-bangalore" },
  { name: "Physics", text: "Motion, light, electricity", to: "/physics-home-tuition-bangalore" },
  { name: "Chemistry", text: "Equations, organic, reactions", to: "/chemistry-home-tuition-bangalore" },
  { name: "Biology", text: "Cells, plants, human body", to: "/biology-home-tuition-bangalore" },
  { name: "English", text: "Grammar, essays, literature", to: "/english-tuition-bangalore" },
  { name: "Science", text: "All three, up to Class 10", to: "/science-tuition-bangalore" },
  { name: "Social Science", text: "History, geography, civics", to: "/social-science-tuition-bangalore" },
  { name: "Hindi", text: "Grammar, reading, writing", to: "/hindi-tuition-bangalore" },
  { name: "Kannada", text: "Grammar, reading, writing", to: "/kannada-tuition-bangalore" },
  { name: "Accounts", text: "Ledgers to balance sheets", to: "/accounts-tuition-bangalore" },
  { name: "Economics", text: "Micro, macro, statistics", to: "/economics-tuition-bangalore" },
  { name: "Business Studies", text: "Management and trade", to: "/business-studies-tuition-bangalore" },
];

// The three plans, as three keys. id: the plan in the fee engine and on the enquiry form.
export const PLAN_KEYS = [
  { id: "foundation", name: "Foundation Starter", metal: "steel", years: "0 to 2 years", list: ["Homework support", "Background-verified tutor"], none: "This plan starts at Class 6." },
  { id: "advance", name: "Advance Growth", metal: "brass", years: "2 to 5 years", list: ["A test or assignment every month", "Tutor from 5 to 8 km around you"], badge: "Most recommended" },
  { id: "elite", name: "Elite Premium", metal: "black", years: "5 to 12 years", list: ["A test or assignment every two weeks", "Doubts answered on WhatsApp", "Nearest tutor first"] },
];

// The questions parents ask first. Shown in full on the page and published as FAQPage data,
// so keep the answers factual. The other questions are on /parent-faqs.
export const FAQS = [
  { q: "How can I find a home tutor in Bangalore?", a: "Share your child's class, board, subjects, locality and preferred timings on the [parent enquiry form](/parent-enquiry), or call or WhatsApp +91 89044 57689. Saraswati Tutorials shortlists tutors who teach that subject and board and can reach your home, sends you up to three tutor profiles, and arranges a demo class with the one you choose." },
  { q: "Is the demo class free?", a: `Yes. The first demo class is free and lasts ${DEMO_HOURS}. If you would like a demo with another tutor, each further demo costs ${rupees(TNC_CONFIG.additionalDemoFeeRs)}, where applicable.` },
  { q: "How much does home tuition cost in Bangalore?", a: `From ${FEE.primary} a month for Classes 1 to 5, ${FEE.class10} for Class 10 and ${FEE.class12} for Class 12 (CBSE, ICSE or State Board). The fee depends on the plan, 3 or 5 days a week and 1 to 2 hours a class. [Plans & Fees](/plans-and-fees) works out the exact figure.` },
  { q: "Do you provide online tuition?", a: "Yes. Along with home tuition, we offer live one-to-one [online classes](/online-tuition-bangalore), which cost about 30% less than home tuition for the same plan and schedule." },
  { q: "Are tutors available for Class 10 and Class 12?", a: "Yes. Board-exam tuition for [Class 10](/class-10-tuition-bangalore) and [Class 12](/class-12-tuition-bangalore) is one of our main services, for CBSE, ICSE / ISC, Karnataka SSLC / PUC, IGCSE and IB." },
  { q: "Can I ask for a female tutor?", a: "Yes, you can ask for a female (or male) tutor on the enquiry form. Availability depends on the subject, locality and schedule." },
  { q: "Can I follow my child's attendance and progress?", a: "Yes. The Parents Portal shows the class dates, the topics covered, and whether each class was done or missed. You can see a [preview of the Parents Dashboard](/parent-dashboard)." },
  { q: "What if the tutor isn't the right fit?", a: "Tell us, and we arrange another tutor. How quickly depends on your plan, and our [Terms & Conditions](/terms-conditions) explain the rules." },
];
