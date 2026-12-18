// Content of the Parents menu: pages for parents looking for a tutor. Rendered by
// pages/parents/ (one design for each page) and prerendered at build time like the other
// public pages. Online Tuition, also in the menu, keeps its text in ./content.js.
// Every fact comes from the product: the enquiry form, the fee engine (../pricing/), the plans
// (../data/plansConfig.js) and the terms (../data/tncConfig.js). No invented numbers,
// reviews or promises. In answers, [text](/path) becomes a link.
import { CONTACT } from "./site.js";
import { PARENT_PATHS } from "./routes.js";
import { feeFrom, rupees } from "./fees.js";
import { TNC_CONFIG } from "../data/tncConfig.js";
import { PARENT_LINKS } from "../components/parents/links.js";

export const PARENTS_UPDATED = "2026-12-18";

const HOME_CRUMB = { name: "Home", path: "/" };
const PHONES = CONTACT.phones.map((phone) => phone.label).join(" or ");
const DEMO_HOURS = TNC_CONFIG.demoDurationHours === 1 ? "an hour" : `${TNC_CONFIG.demoDurationHours} hours`;
const EXTRA_DEMO = rupees(TNC_CONFIG.additionalDemoFeeRs);
const CONFIRM_HOURS = TNC_CONFIG.tutorReservationHours;
const MAKE_UP_HOURS = TNC_CONFIG.classCompensationNoticeHours;
const ONBOARDING = TNC_CONFIG.admissionFeePercent;
const FEE = { primary: rupees(feeFrom("3")), class10: rupees(feeFrom("10")), class12: rupees(feeFrom("12")) };

// The choices on the pages that work out a fee or write a request. Values are what the
// fee engine reads (see pricing/feeEngine.js).
export const CLASS_CHOICES = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "Degree Courses"].map((value) => ({
  value,
  label: value === "Degree Courses" ? "Degree" : `Class ${value}`,
  short: value === "Degree Courses" ? "Degree" : value,
}));
export const BOARD_CHOICES = [
  { value: "CBSE", label: "CBSE" },
  { value: "ICSE", label: "ICSE / ISC" },
  { value: "StateBoard", label: "State Board" },
  { value: "NIOS", label: "NIOS" },
  { value: "IGCSE", label: "IGCSE" },
  { value: "IB", label: "IB" },
];
// The subjects on the parent enquiry form
export const SUBJECT_CHOICES = ["Maths", "Science", "Physics", "Chemistry", "Biology", "Social Studies", "EVS", "English", "Hindi", "Kannada", "Tamil", "Telugu", "Marathi", "French", "Sanskrit", "Computers", "Accounts"];

// Bangalore areas with a page of their own
export const AREAS = [
  { name: "Marathahalli", path: "/home-tuition-marathahalli" },
  { name: "Whitefield", path: "/home-tuition-whitefield" },
  { name: "Bellandur", path: "/home-tuition-bellandur" },
  { name: "Sarjapur Road", path: "/home-tuition-sarjapur-road" },
  { name: "HSR Layout", path: "/home-tuition-hsr-layout" },
  { name: "Koramangala", path: "/home-tuition-koramangala" },
  { name: "Indiranagar", path: "/home-tuition-indiranagar" },
  { name: "Jayanagar", path: "/home-tuition-jayanagar" },
  { name: "Electronic City", path: "/home-tuition-electronic-city" },
  { name: "Yelahanka", path: "/home-tuition-yelahanka" },
];

// What every tutor we send has done (as on Our Approach)
const CHECKS = [
  "Applied on our [tutor verification form](/tutor-verification), with qualifications, subjects, boards, the areas they can reach and teaching experience.",
  "Had the profile reviewed by our team before any parent sees it.",
  "Been background-verified, and from the Advance Growth plan up, checked against a government ID and education certificates.",
  "Signed a tutor agreement with Saraswati Tutorials before the first class.",
];

const FAQ = {
  find: { q: "How can I find a home tutor in Bangalore?", a: `Share your child's class, board, subjects, locality and preferred timings on the [parent enquiry form](/parent-enquiry), or call or WhatsApp ${PHONES}. We shortlist tutors who teach that subject and board and can reach your home, send you up to three tutor profiles, and arrange a demo class with the one you choose.` },
  need: { q: "What do you need to know to find a tutor?", a: "Your child's class, board and subjects, your locality, and the days and times that suit you. You can also ask for a tutor who speaks a particular language, a teaching style, or a male or female tutor." },
  female: { q: "Can I ask for a female tutor?", a: "Yes, you can ask for a female (or male) tutor on the enquiry form. Availability depends on the subject, locality and schedule." },
  far: { q: "What if no home tutor can reach us?", a: "Then we offer [online one-to-one classes](/online-tuition-bangalore), with a tutor from the same panel, chosen the same way." },
  areas: { q: "Which Bangalore areas do you cover?", a: "We arrange home tutors across Bangalore. Our busiest areas are [Marathahalli](/home-tuition-marathahalli), [Whitefield](/home-tuition-whitefield), [Bellandur](/home-tuition-bellandur) and [Sarjapur Road](/home-tuition-sarjapur-road), and we also cover [HSR Layout](/home-tuition-hsr-layout), [Koramangala](/home-tuition-koramangala), [Indiranagar](/home-tuition-indiranagar), [Jayanagar](/home-tuition-jayanagar), [Electronic City](/home-tuition-electronic-city), [Yelahanka](/home-tuition-yelahanka) and other localities. Tutors are matched by the distance to your home." },
  mumbai: { q: "Do you have tutors in Mumbai as well?", a: "Yes. Along with Bangalore, we arrange home and online tutors for students in [Mumbai](https://mumbai.saraswatitutorial.com/)." },
  boards: { q: "Which boards and classes do your tutors teach?", a: "Classes 1 to 12 and degree courses, for CBSE, ICSE / ISC, IGCSE, IB, the Karnataka State Board and NIOS. You can [compare the six boards](/boards) side by side." },
  demo: { q: "Is the demo class free?", a: `Yes. The first demo class is free and lasts ${DEMO_HOURS}. If you would like a demo with another tutor, each further demo costs ${EXTRA_DEMO}, where applicable.` },
  profiles: { q: "How many tutor profiles will we see?", a: "Up to three. They teach your child's subject and board and can reach your home, or teach online. You compare them and pick one for the demo class." },
  confirm: { q: "How long do we have to decide after the demo?", a: `If the demo went well, confirm within ${CONFIRM_HOURS} hours, and the tutor's time is kept for your child.` },
  days: { q: "How many classes a week can my child take?", a: "You choose 3 or 5 days a week, and 1, 1.5 or 2 hours a class. The days and the time are agreed with you before classes start." },
  track: { q: "Can I follow my child's classes?", a: "Yes. Every class is marked done or missed in the Parents Portal, with the topics covered. You can see a [preview of the Parents Dashboard](/parent-dashboard)." },
  missed: { q: "What happens if a class is missed?", a: `Every class is recorded as done or missed. A class missed with ${MAKE_UP_HOURS} hours' notice is made up.` },
  tests: { q: "Do tutors give tests and homework support?", a: "Yes, on your plan's schedule: homework support on Foundation, a monthly test or assignment on Advance Growth, and one every two weeks on Elite Mentor." },
  plans: { q: "What plans do you offer?", a: "Three: Foundation (tutors with 0 to 2 years' experience, from Class 6), Advance Growth (2 to 5 years) and Elite Mentor (5 to 12 years). They differ in tutor experience, how near the tutor is, tests, doubt support and replacement. [Plans & Fees](/plans-and-fees) compares them." },
  cost: { q: "How much does home tuition cost in Bangalore?", a: `From ${FEE.primary} a month for Classes 1 to 5, ${FEE.class10} for Class 10 and ${FEE.class12} for Class 12 (CBSE, ICSE or State Board). Your fee depends on the plan, 3 or 5 days a week and 1, 1.5 or 2 hours a class. [Plans & Fees](/plans-and-fees) works out the exact figure.` },
  online: { q: "Is online tuition cheaper than home tuition?", a: "Yes. For the same plan and schedule, online classes cost about 30% less." },
  pay: { q: "When do we pay?", a: `The first demo class is free. After you confirm the tutor, a one-time Parents Onboarding Fee of ${ONBOARDING}% of one month's fee is paid before the first class, and the monthly fee is due from the second month. Our [Terms & Conditions](/terms-conditions) have the details.` },
  select: { q: "How do you choose the tutors?", a: "By subject, board, qualifications, experience, availability and the distance to your home. Every profile is reviewed by our team before a parent sees it, every tutor is background-verified, and every tutor signs a tutor agreement with us." },
  change: { q: "What if the tutor isn't the right fit?", a: "Tell us, and we arrange another tutor. How quickly depends on your plan, and our [Terms & Conditions](/terms-conditions) explain the rules." },
  setup: { q: "What does my child need for online classes?", a: "A laptop or tablet with a camera and microphone, a stable internet connection and a quiet place to sit. A notebook kept only for tuition makes revision easier." },
  sameTutors: { q: "Are online tutors different from home tutors?", a: "They come from the same panel and are shortlisted the same way: by class, board, subject and your preferences. The only difference is that classes happen on a video call." },
};

// ─── Find a Tutor ────────────────────────────────────────────────────────────

const FIND = {
  path: "/find-a-tutor",
  title: "Find a Home Tutor in Bangalore | Saraswati Tutorials",
  description: "Tell us your child's class, board, subjects and area. We send up to three tutor profiles and arrange a free demo class. Home or online, Classes 1 to 12.",
  h1: "Find a tutor",
  intro: "Write down what your child needs, the way you would put an ad in the paper. We read it, and send you up to three tutors who fit.",
  photo: "why-thinking",
  next: {
    heading: "What happens when you send it",
    steps: [
      { title: "Up to three tutor profiles", text: "Tutors who teach that subject and board and can reach your home, or teach online. You compare them and pick one." },
      { title: "A free demo class", text: `The first demo is free and lasts ${DEMO_HOURS}. Your child meets the tutor before anything is fixed.` },
      { title: `You confirm within ${CONFIRM_HOURS} hours`, text: "If the demo went well, confirm, and the tutor's time is kept for your child." },
    ],
  },
  checks: { heading: "Every tutor we send has", list: CHECKS },
  asks: { heading: "You can also ask for", list: ["A female or a male tutor", "A tutor who speaks your language", "A teaching style, such as patient and step by step"] },
  faqs: [FAQ.need, FAQ.female, FAQ.far],
};

// ─── Home Tuition ────────────────────────────────────────────────────────────

const HOME = {
  path: "/home-tuition-bangalore",
  title: "Home Tutors in Bangalore for Classes 1 to 12 | Saraswati Tutorials",
  description: `One-to-one home tuition in Bangalore: a background-verified tutor teaches your child at home, 3 or 5 days a week. Classes 1 to 12 and degree courses, all boards. From ${FEE.primary} a month.`,
  h1: "Home tuition in Bangalore",
  intro: "A tutor comes to your home and teaches one student, your child, at their own table. On the days and at the time you choose.",
  photo: "tutor-home",
  visit: {
    heading: "A class at home",
    steps: [
      { title: "On your days", text: "3 or 5 days a week, at the time agreed with you. The same tutor every class." },
      { title: "One student", text: "No batch. Lessons follow your child's school syllabus, at your child's pace." },
      { title: "Every class logged", text: "Marked done or missed in the Parents Portal, with the topics covered." },
      { title: "Tests on your plan", text: "Homework support on Foundation, a monthly test on Advance Growth, one every two weeks on Elite Mentor." },
    ],
  },
  checks: { heading: "Who comes to your door", list: CHECKS },
  areas: { heading: "Areas our home tutors reach", text: "Tutors are matched by the distance to your home. Where no home tutor can reach you, we offer [online classes](/online-tuition-bangalore)." },
  faqs: [
    FAQ.cost,
    { q: "How near will the tutor live?", a: "We match tutors by the distance to your home. On the Advance Growth plan the tutor is within 5 to 8 km, and on Elite Mentor we look for the nearest available tutor." },
    { q: "Can I sit in on a class?", a: `Sit in on the demo class. It is free, lasts ${DEMO_HOURS}, and shows you how the tutor teaches before anything is fixed.` },
    FAQ.missed,
    { q: "Is home tuition better than online?", a: "Most of our Bangalore families choose home tuition. Online classes are the same one-to-one teaching without the travel, and cost about 30% less. [Online tuition](/online-tuition-bangalore) explains when it makes sense." },
  ],
};

// ─── How It Works ────────────────────────────────────────────────────────────

const HOW = {
  path: "/how-it-works",
  title: "How It Works: From Enquiry to the First Class | Saraswati Tutorials",
  description: "How Saraswati Tutorials finds a home or online tutor: share your needs, get up to three tutor profiles, take a free demo class, confirm, and follow every class in the Parents Portal.",
  h1: "How it works",
  intro: "Seven steps, from your first message to classes that run every week. Roll the dice or tap a square to see what you do, and what we do, at each one.",
  photo: "about-home",
  steps: [
    { id: "ask", mark: "Tell us", title: "You tell us what your child needs", you: "Share the class, board, subjects, your locality and the days and times that suit you, on the [enquiry form](/parent-enquiry), by phone or on WhatsApp.", we: "Read it, and look for tutors who teach that subject and board." },
    { id: "shortlist", mark: "Shortlist", title: "We send up to three profiles", you: "Compare the profiles, and pick one.", we: "Shortlist tutors who teach that subject and board and can reach your home, or teach online." },
    { id: "demo", mark: "Demo", title: "A free demo class", you: "Sit in, and watch whether your child talks and solves, or only listens.", we: `Arrange the demo. The first one is free and lasts ${DEMO_HOURS}. A demo with another tutor costs ${EXTRA_DEMO}, where applicable.` },
    { id: "confirm", mark: "Confirm", title: `You confirm within ${CONFIRM_HOURS} hours`, you: `If the demo went well, confirm within ${CONFIRM_HOURS} hours.`, we: "Keep the tutor's time for your child, and fix the days and the class time." },
    { id: "classes", mark: "Classes", title: "Classes begin on your days", you: "3 or 5 days a week, 1, 1.5 or 2 hours a class, at the agreed time.", we: "Mark every class done or missed in the Parents Portal, with the topics covered." },
    { id: "tests", mark: "Tests", title: "Tests on your plan's schedule", you: "Ask for the test schedule when classes start.", we: "Homework support on Foundation, a monthly test or assignment on Advance Growth, and one every two weeks on Elite Mentor." },
    { id: "adjust", mark: "Adjust", title: "If something doesn't fit, we fix it", you: `Tell us ${MAKE_UP_HOURS} hours ahead if a class must be missed, or if the tutor isn't the right fit.`, we: "Make up the missed class, or arrange another tutor. How quickly depends on your plan." },
  ],
  ready: { heading: "Keep this ready", list: ["Your child's class and board", "The subjects", "Your locality, or online", "The days and times that suit you"] },
  faqs: [FAQ.demo, FAQ.profiles, FAQ.change, FAQ.track],
};

// ─── Plans & Fees ────────────────────────────────────────────────────────────

const PLANS_AND_FEES = {
  path: "/plans-and-fees",
  title: "Tuition Fees in Bangalore: Plans and Monthly Fees | Saraswati Tutorials",
  description: `Work out the monthly fee for home or online tuition in Bangalore: pick the class, board, plan, days and hours. From ${FEE.primary} a month for Classes 1 to 5.`,
  h1: "Plans & fees",
  intro: "Pick your child's class, board and schedule, and the till prints the monthly fee. The same prices as the enquiry form, worked out the same way.",
  photo: "about-family",
  pay: {
    heading: "When you pay",
    list: [
      `The first demo class is free. A demo with another tutor costs ${EXTRA_DEMO}, where applicable.`,
      `After you confirm the tutor, a one-time Parents Onboarding Fee of ${ONBOARDING}% of one month's fee is paid before the first class.`,
      "The monthly fee is due from the second month.",
    ],
  },
  faqs: [
    { q: "How is the monthly fee worked out?", a: "From your child's class and board, the plan, 3 or 5 days a week and 1, 1.5 or 2 hours a class. The fee is for one student, for a month." },
    { q: "Which plan is for Classes 1 to 5?", a: "Advance Growth or Elite Mentor. The Foundation plan starts at Class 6." },
    FAQ.online,
    { q: "Do IGCSE and IB cost more?", a: "Yes. For the same class, plan and schedule, IGCSE is 25% more and IB 40% more than CBSE, ICSE or State Board." },
    FAQ.pay,
  ],
};

// ─── FAQs ────────────────────────────────────────────────────────────────────

const FAQS = {
  path: "/parent-faqs",
  title: "FAQs for Parents: Home & Online Tuition | Saraswati Tutorials",
  description: "Answers for parents: finding a tutor, the free demo class, classes and the Parents Portal, plans and fees, tutor checks and online classes.",
  h1: "Questions parents ask",
  intro: `Pull out a drawer, or search the files. If your question isn't here, call or WhatsApp ${PHONES}.`,
  photo: "quiet-desk",
  // The drawers of the cabinet, top to bottom
  topics: [
    { id: "finding", label: "Finding a tutor" },
    { id: "demo", label: "The demo class" },
    { id: "classes", label: "Classes" },
    { id: "fees", label: "Plans and fees" },
    { id: "tutors", label: "Our tutors" },
    { id: "online", label: "Online classes" },
  ],
  faqs: [
    { topic: "finding", ...FAQ.find },
    { topic: "finding", ...FAQ.need },
    { topic: "finding", ...FAQ.areas },
    { topic: "finding", ...FAQ.boards },
    { topic: "finding", ...FAQ.mumbai },
    { topic: "demo", ...FAQ.demo },
    { topic: "demo", ...FAQ.profiles },
    { topic: "demo", ...FAQ.confirm },
    { topic: "classes", ...FAQ.days },
    { topic: "classes", ...FAQ.track },
    { topic: "classes", ...FAQ.missed },
    { topic: "classes", ...FAQ.tests },
    { topic: "fees", ...FAQ.plans },
    { topic: "fees", ...FAQ.cost },
    { topic: "fees", ...FAQ.online },
    { topic: "fees", ...FAQ.pay },
    { topic: "tutors", ...FAQ.select },
    { topic: "tutors", ...FAQ.female },
    { topic: "tutors", ...FAQ.change },
    { topic: "online", ...FAQ.setup },
    { topic: "online", ...FAQ.sameTutors },
    { topic: "online", ...FAQ.far },
  ],
};

// ─── Online Tuition: the parts its new design adds to the page in content.js ───

export const ONLINE_EXTRAS = {
  photo: "approach-online",
  // Ticked one by one in "Check your setup"
  setup: [
    { id: "device", title: "A laptop or tablet", text: "With a camera and a microphone." },
    { id: "net", title: "Stable internet", text: "So the video doesn't freeze mid-sum." },
    { id: "room", title: "A quiet place to sit", text: "The same spot every class, if you can." },
    { id: "book", title: "A tuition notebook", text: "Kept only for tuition: revision is easier." },
  ],
};

// Each page takes its name and one-line summary from the menu
export const PARENT_PAGE_LIST = [FIND, HOME, HOW, PLANS_AND_FEES, FAQS].map((page) => {
  const link = PARENT_LINKS.find((item) => item.to === page.path);
  return { ...page, linkLabel: link.title, menuText: link.text, crumbs: [HOME_CRUMB, { name: link.title, path: page.path }] };
});
export const PARENT_PAGES = Object.fromEntries(PARENT_PAGE_LIST.map((page) => [page.path, page]));

const unmatched = PARENT_PATHS.filter((path) => !PARENT_PAGES[path]);
if (unmatched.length || PARENT_PAGE_LIST.length !== PARENT_PATHS.length) {
  throw new Error(`seo/routes.js and seo/parents.js disagree: ${unmatched.join(", ") || "different counts"}`);
}
