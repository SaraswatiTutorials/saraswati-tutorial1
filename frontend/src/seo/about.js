// Content of the About Us menu: About Saraswati Tutorials, Our Approach and Why Choose Us.
// Rendered by pages/about/ (each page has its own design) and prerendered to static HTML at
// build time like the other public pages.
//
// Every fact here comes from the product or another page of the site:
//   process       the parent enquiry form and HOW_IT_WORKS in content.js
//   plans         data/plansConfig.js (the Plans section on the home page)
//   demo, notice  data/tncConfig.js (Terms & Conditions)
//   numbers       the home page (parents) and the Terms page (tutor panel)
//   contact       seo/site.js, and SiteFooter.jsx for Mumbai
// Keep them true: search engines and AI assistants quote these pages.
import { feeFrom, rupees } from "./fees.js";
import { CONTACT, OFFER } from "./site.js";
import { TNC_CONFIG } from "../data/tncConfig.js";
import { ABOUT_PATHS } from "./routes.js";

export const ABOUT_UPDATED = "2026-12-17";

const HOME_CRUMB = { name: "Home", path: "/" };
const ABOUT_CRUMB = { name: "About Us", path: "/about-us" };

const DEMO_HOURS = TNC_CONFIG.demoDurationHours === 1 ? "an hour" : `${TNC_CONFIG.demoDurationHours} hours`;
const EXTRA_DEMO = rupees(TNC_CONFIG.additionalDemoFeeRs);
const CONFIRM_HOURS = TNC_CONFIG.tutorReservationHours;
const MAKE_UP_HOURS = TNC_CONFIG.classCompensationNoticeHours;
const FEE_FROM = rupees(feeFrom("3"));
const PHONES = CONTACT.phones.map((phone) => phone.label);

// Shown on the home page and the Terms page; change them there too
export const NUMBERS = [
  { value: "10,623+", label: "parents have trusted us" },
  { value: "3,200+", label: "verified tutors on our panel" },
  { value: String(OFFER.boards.length), label: "school boards taught" },
  { value: "1 to 12", label: "school classes, and degree courses" },
];

// ─── About Saraswati Tutorials ───────────────────────────────────────────────

const ABOUT_US = {
  path: "/about-us",
  linkLabel: "About Saraswati Tutorials",
  title: "About Saraswati Tutorials | Home Tuition in Bangalore",
  description: "Saraswati Tutorials finds one private tutor for one child, for home or online tuition in Bangalore and Mumbai. Who we are, how we work and how to reach us.",
  h1: "About Saraswati Tutorials",
  intro: "We find one tutor for one child, for classes at home or online, in Bangalore and Mumbai. Then we stay involved, class after class.",
  photo: { name: "about-study", caption: "One pencil, one notebook, one child." },
  // The tall print in the hero, our own picture with our message, and the note taped beside it
  sign: { name: "about-sign", caption: "The right tutor, a brighter future." },
  note: { text: "We believe in every child.", sign: "Saraswati Tutorials" },
  letter: {
    greeting: "Dear parents,",
    paragraphs: [
      "You know your child better than anyone. You know which subject keeps them up at night, how they like things explained, and how many weeks are left before the exam. So that is where we start.",
      "Tell us your child's class, board and subjects, your area, and the days and times that suit you. If you would like a tutor who speaks a particular language, who teaches in a certain style, or a male or female tutor, tell us that too. We look for tutors who teach that subject and board and can reach your home, or teach online, and send you up to three profiles.",
      `Your child meets the tutor you pick in a demo class first. The first demo is free and lasts ${DEMO_HOURS}. Regular classes begin only when you are happy.`,
      "After that, we stay with you. Every class is marked in the Parents Portal, with the topics covered. Tests come on the schedule of your plan. And if a tutor isn't the right fit, we arrange another.",
      "That is what we mean by “Beyond Tuition”.",
    ],
    signoff: "With warm regards,",
    signature: "Team Saraswati Tutorials",
    place: "Bangalore and Mumbai",
  },
  // A dictionary page: the words in our name and our tagline
  words: [
    {
      word: "Saraswati",
      say: "sa·ras·wa·tee",
      kind: "noun",
      senses: [
        "In Indian tradition, the goddess of knowledge, learning, music and the arts. In many homes, children place their books before her during Saraswati Puja.",
        "A tuition service in Bangalore and Mumbai that carries her name.",
      ],
    },
    {
      word: "Beyond Tuition",
      say: "bi·yond tyoo·ish·un",
      kind: "our tagline",
      senses: [
        "The care that goes around a class, and not only the class itself: choosing the right tutor, a demo before anything is fixed, a record of every class for parents, and a new tutor when one isn't the right fit.",
      ],
    },
    {
      word: "one-to-one",
      say: "wun·tuh·wun",
      kind: "adjective",
      senses: ["One student, one tutor, one pace. We are not a coaching centre, and there are no batches."],
    },
  ],
  cities: [
    {
      id: "bangalore",
      name: "Bangalore",
      local: { lang: "kn", text: "ಬೆಂಗಳೂರು" },
      code: "BLR",
      photo: "about-bangalore",
      caption: "Vidhana Soudha, Bengaluru",
      text: "Where most of our families and tutors are. Our busiest areas are Marathahalli, Whitefield, Bellandur and Sarjapur Road, and we arrange tutors across the city, from Yelahanka to Electronic City. If no tutor can reach your home, we offer one-to-one online classes.",
      links: [
        { to: "/areas-we-serve", label: "All areas we serve" },
        { to: "/tuition-services", label: "Tuition services" },
      ],
      phone: CONTACT.phones[0],
      email: CONTACT.email,
    },
    {
      id: "mumbai",
      name: "Mumbai",
      local: { lang: "mr", text: "मुंबई" },
      code: "MUM",
      photo: "about-mumbai",
      caption: "Gateway of India, Mumbai",
      text: "Families in Mumbai can ask for a home or online tutor in the same way, on our Mumbai site, with its own support team.",
      links: [{ href: "https://mumbai.saraswatitutorial.com/", label: "Our Mumbai site" }],
      phone: CONTACT.phones[1],
      email: "services@saraswatitutorial.com",
    },
  ],
  faqs: [
    {
      q: "What is Saraswati Tutorials?",
      a: `Saraswati Tutorials is a tuition service that matches school and college students with private tutors for one-to-one classes, at home or online. It works in Bangalore and Mumbai, for ${OFFER.classes.toLowerCase()}, across ${OFFER.boards.join(", ")}.`,
    },
    {
      q: "Is Saraswati Tutorials a coaching centre?",
      a: "No. There are no batches. Each student has their own tutor, chosen for the student's class, board, subjects, location and timings, and classes happen at the student's home or online.",
    },
    {
      q: "What does “Beyond Tuition” mean?",
      a: "It is our tagline. A class is only part of the work: we choose the tutor with you, start with a demo class, log every class for parents in the Parents Portal, and arrange a new tutor if the first one isn't the right fit.",
    },
    {
      q: "How do I contact Saraswati Tutorials?",
      a: `Call or WhatsApp ${PHONES.join(" or ")}, or email ${CONTACT.email}. To request a tutor, fill in the [parent enquiry form](/parent-enquiry). Tutors who want to join use the [tutor verification form](/tutor-verification).`,
    },
  ],
  crumbs: [HOME_CRUMB, ABOUT_CRUMB],
};

// ─── Our Approach ────────────────────────────────────────────────────────────

const OUR_APPROACH = {
  path: "/our-approach",
  linkLabel: "Our Approach",
  title: "Our Approach to Home Tuition | Saraswati Tutorials",
  description: "How we arrange a home or online tutor in Bangalore: we take your child's measure, send up to three tutor profiles, start with a free demo and log every class.",
  h1: ["Made to measure.", "Our approach to home tuition"],
  intro: "A good tailor measures first and cuts later. We work the same way. Before we suggest a tutor, we take your child's measure: the class, the board, the subjects, your area and timings, and the kind of teacher your child gets along with.",
  photo: { name: "approach-measure", caption: "Measure first, cut later." },
  // The parent enquiry form, as a tailor's order slip. The handwritten answers are an example.
  slip: [
    { label: "Class", asks: "1 to 12, or a degree course", example: "Class 9" },
    { label: "Board", asks: "CBSE, ICSE, IGCSE, IB, State Board or NIOS", example: "ICSE" },
    { label: "Subjects", asks: "One subject or several", example: "Maths, Physics" },
    { label: "Area", asks: "Your locality, so a tutor can reach you", example: "HSR Layout" },
    { label: "Days", asks: "3 or 5 days a week", example: "Mon, Wed, Fri" },
    { label: "Hours", asks: "1, 1.5 or 2 hours a class", example: "5 to 6.30 pm" },
    { label: "Mode", asks: "At home or online", example: "At home" },
    { label: "Language", asks: "If you have a preference", example: "Kannada or English", optional: true },
    { label: "Style", asks: "If you have a preference", example: "Patient, step by step", optional: true },
    { label: "Tutor", asks: "Male or female, if it matters", example: "Either", optional: true },
  ],
  steps: [
    { mark: "Measure", title: "You tell us what your child needs", text: "On the [parent enquiry form](/parent-enquiry), by phone or on WhatsApp. It takes a few minutes." },
    { mark: "Shortlist", title: "We send up to three tutor profiles", text: "Tutors who teach that subject and board and can reach your home, or teach online. You compare them and pick one." },
    { mark: "Trial", title: "A demo class comes first", text: `The first demo is free and lasts ${DEMO_HOURS}. Your child meets the tutor before anything is fixed.` },
    { mark: "Confirm", title: `You confirm within ${CONFIRM_HOURS} hours`, text: `If the demo went well, confirm within ${CONFIRM_HOURS} hours and the tutor's time is kept for your child.` },
    { mark: "Classes", title: "Classes begin on your days", text: "3 or 5 days a week, at the agreed time. Each class is marked done or missed in the Parents Portal, with the topics covered." },
    { mark: "Check", title: "Tests on your plan's schedule", text: "Homework support on Foundation, a monthly test or assignment on Advance Growth, and one every two weeks on Elite Mentor." },
    { mark: "Adjust", title: "If something doesn't fit, we fix it", text: `A class missed with ${MAKE_UP_HOURS} hours' notice is made up. If the tutor isn't the right fit, we arrange another.` },
  ],
  checks: [
    "Applies on our [tutor verification form](/tutor-verification), with qualifications, subjects, boards, the areas they can reach and teaching experience.",
    "The profile is reviewed by our team before any parent sees it.",
    "Background-verified, and from the Advance Growth plan up, checked against a government ID and education certificates.",
    "Signs a tutor agreement with Saraswati Tutorials before the first class.",
    "Parents tell us how the demo went before regular classes are confirmed.",
  ],
  online: {
    photo: { name: "approach-laptop" },
    title: "At home, or online",
    text: [
      "At home, the tutor sits with your child at their own study table. Online classes are one-to-one as well: live, with a tutor from the same panel, and about 30% cheaper.",
      "Online suits families outside the areas our home tutors reach, and weeks when travel is hard. The approach stays the same: the measure, the shortlist, the demo and the log.",
    ],
    link: { to: "/online-tuition-bangalore", label: "Online tuition in Bangalore" },
  },
  never: [
    { title: "We don't put your child in a batch.", text: "One tutor teaches one student, at that student's pace." },
    { title: "We don't fix a tutor you haven't seen teach.", text: "Every match starts with a demo class." },
    { title: "We don't hide the fee.", text: `Each plan shows a monthly fee for your child's class in the [Plans section](/#plans), before you enquire. Home tuition starts from ${FEE_FROM} a month for Classes 1 to 5.` },
  ],
  faqs: [
    {
      q: "What do you need to know to find a tutor?",
      a: "Your child's class, board and subjects, your locality, and the days and times that suit you. You can also ask for a tutor who speaks a particular language, a teaching style, or a male or female tutor.",
    },
    {
      q: "Is the demo class free?",
      a: `Yes. The first demo class is free and lasts ${DEMO_HOURS}. If you would like a demo with another tutor, each further demo costs ${EXTRA_DEMO}, where applicable.`,
    },
    {
      q: "Can we change the tutor?",
      a: "Yes. If the tutor isn't the right fit, we arrange a replacement. How quickly depends on your plan, and the [Terms & Conditions](/terms-conditions) explain the rules.",
    },
    {
      q: "How do parents know what happens in each class?",
      a: "Every class is marked done or missed in the Parents Portal, with the topics covered. You can see a [preview of the Parents Dashboard](/parent-dashboard).",
    },
  ],
  crumbs: [HOME_CRUMB, ABOUT_CRUMB, { name: "Our Approach", path: "/our-approach" }],
};

// ─── Why Choose Us ───────────────────────────────────────────────────────────

const WHY_CHOOSE_US = {
  path: "/why-choose-us",
  linkLabel: "Why Choose Us",
  title: "Why Choose Saraswati Tutorials | Home Tuition in Bangalore",
  description: "Why Bangalore parents choose Saraswati Tutorials for home and online tuition: one-to-one classes, verified tutors, a free first demo and every class logged.",
  h1: "Why parents choose Saraswati Tutorials",
  intro: "A school report says how a student did. This one is about us. Each reason comes with a way for you to check it yourself, before you pay a rupee.",
  photo: { name: "why-group", caption: "Learning with a smile" },
  // The report card: what parents look for, what we do, and how to check
  report: [
    { subject: "Attention", wants: "Attention for one child", we: "One student, one tutor. Lessons follow your child's school syllabus and pace.", check: "Sit in on the demo class." },
    { subject: "Trust", wants: "A tutor you can trust at home", we: "Profiles reviewed by our team, background-verified tutors, and a signed tutor agreement.", check: "Ask for the tutor's profile before the demo." },
    { subject: "Choice", wants: "A say in who teaches", we: "Up to three tutor profiles to compare, matched to your board, subjects and area.", check: "Count the profiles we send you." },
    { subject: "Trial", wants: "Try before you commit", we: `The first demo class is free and lasts ${DEMO_HOURS}.`, check: "Book it on the [enquiry form](/parent-enquiry)." },
    { subject: "Record", wants: "Know what happens in every class", we: "Each class marked done or missed in the Parents Portal, with the topics covered.", check: "See the [Parents Dashboard preview](/parent-dashboard)." },
    { subject: "Progress", wants: "Progress you can see", we: "Tests or assignments on your plan's schedule: monthly on Advance Growth, every two weeks on Elite Mentor.", check: "Ask for the test schedule when classes start." },
    { subject: "Cover", wants: "Help when plans change", we: `A class missed with ${MAKE_UP_HOURS} hours' notice is made up, and a new tutor if the first isn't the right fit.`, check: "Read the rules in our [Terms & Conditions](/terms-conditions)." },
    { subject: "Fees", wants: "A fee you know in advance", we: `A monthly fee for your child's class on every plan, from ${FEE_FROM} for Classes 1 to 5 at home.`, check: "Pick your child's class in the [Plans section](/#plans)." },
    { subject: "Boards", wants: "A tutor who knows the board", we: "Tutors for CBSE, ICSE / ISC, IGCSE, IB, Karnataka State Board and NIOS.", check: "Compare the boards on our [Boards page](/boards)." },
  ],
  remark: "Don't take our word for it. Book the free demo and judge for yourself.",
  // "Sounds like your home?": one situation, one answer
  homes: [
    {
      id: "shy",
      says: "My child is shy and won't ask questions in class.",
      photo: "why-thinking",
      answer: "One-to-one is made for this: there are no classmates watching. Tell us about it on the enquiry form, and ask for a tutor with a patient, step-by-step style. The demo class will show you quickly whether they get along.",
      links: [{ to: "/parent-enquiry", label: "Request a tutor" }],
    },
    {
      id: "boards",
      says: "Board exams are this year.",
      photo: "why-exam",
      answer: "Look at the Elite Mentor plan: senior tutors with 5 to 12 years of experience, a test every two weeks, and WhatsApp doubt support with the same tutor. Our exam preparation page has the 2027 board dates and a study plan.",
      links: [
        { to: "/exam-preparation", label: "Exam preparation" },
        { to: "/class-10-tuition-bangalore", label: "Class 10 tuition" },
        { to: "/class-12-tuition-bangalore", label: "Class 12 tuition" },
      ],
    },
    {
      id: "busy",
      says: "We both work, and evenings are busy.",
      photo: "about-family",
      answer: "Classes are fixed at the times you choose, 3 or 5 days a week. The Parents Portal shows every class and the topics covered, so you can follow along from work.",
      links: [{ to: "/parent-dashboard", label: "See the Parents Dashboard" }],
    },
    {
      id: "tried",
      says: "We tried a tutor before, and it didn't work.",
      photo: "approach-tutor",
      answer: "This time you choose from up to three profiles, and your child meets the tutor in a demo before anything is fixed. If the tutor still isn't right, we arrange another.",
      links: [{ to: "/our-approach", label: "How we choose tutors" }],
    },
    {
      id: "far",
      says: "No tutor seems to come to our area.",
      photo: "why-laptop",
      answer: "We match tutors by the real distance to your home, across Bangalore. If no one can reach you, online classes are one-to-one too, with a tutor from the same panel, at about 30% lower fees.",
      links: [
        { to: "/areas-we-serve", label: "Areas we serve" },
        { to: "/online-tuition-bangalore", label: "Online tuition" },
      ],
    },
    {
      id: "board",
      says: "Our child studies IGCSE or IB.",
      photo: "why-college",
      answer: "We arrange tutors for IGCSE and IB as well as CBSE, ICSE and State Board, who teach from the same syllabus your child's school follows.",
      links: [
        { to: "/igcse-tuition-bangalore", label: "IGCSE tuition" },
        { to: "/ib-tuition-bangalore", label: "IB tuition" },
      ],
    },
  ],
  // An honest comparison. Coaching centres differ, so the middle column says "usually".
  compare: {
    head: ["", "Saraswati Tutorials", "A coaching centre", "Finding a tutor yourself"],
    rows: [
      ["Students in a class", "One", "A batch, usually", "One"],
      ["Where", "Your home, or online", "At the centre", "Usually your home"],
      ["Who teaches", "You choose from up to three profiles", "The centre decides, usually", "Whoever you find"],
      ["Background check", "Done before a tutor is offered", "Up to the centre", "Up to you"],
      ["Try first", "First demo class free", "Varies", "Ask the tutor"],
      ["A record of each class", "Parents Portal, with topics", "Varies", "Usually none"],
      ["If it doesn't work", "We arrange another tutor", "Change the batch or centre", "Start looking again"],
    ],
    note: "A coaching class can suit a student who enjoys a group and already keeps up in school. One-to-one helps most when a child is shy about asking, has gaps from earlier classes, or needs classes fitted around a busy day.",
  },
  // How to choose the best home tutor in Bangalore, whoever you choose
  checklist: [
    "Ask for a demo class before you pay a monthly fee.",
    "Check that the tutor knows your child's board, and not only the subject.",
    "Ask how far the tutor travels. Long journeys mean late classes.",
    "Ask how you will know what was taught in each class.",
    "Ask what happens if the tutor leaves or isn't the right fit.",
    "Compare fees for the same days a week and hours a class.",
  ],
  faqs: [
    {
      q: "Which is the best home tuition in Bangalore?",
      a: "The best tuition is the one that fits your child: their board, class, subjects, pace and timings, with a tutor they get along with, and a way for you to see progress. Saraswati Tutorials arranges one-to-one home and online tutors in Bangalore for Classes 1 to 12 and degree courses, with a free first demo class, a log of every class in the Parents Portal, and a new tutor if the first one isn't the right fit.",
    },
    {
      q: "Is the first demo class really free?",
      a: `Yes. The first demo class is free and lasts ${DEMO_HOURS}. A demo with a second tutor costs ${EXTRA_DEMO}, where applicable.`,
    },
    {
      q: "Is online tuition as good as home tuition?",
      a: "It depends on the child. Our online classes are live and one-to-one, with tutors from the same panel, and cost about 30% less. Younger children often need a tutor beside them; older students who are at ease on a laptop usually manage well online. A demo class is the quickest way to find out.",
    },
    {
      q: "Which areas of Bangalore do you cover?",
      a: "We arrange tutors across Bangalore. Our busiest areas are Marathahalli, Whitefield, Bellandur and Sarjapur Road, and we also cover HSR Layout, Koramangala, Indiranagar, Jayanagar, Electronic City, Yelahanka and more. See [all areas we serve](/areas-we-serve).",
    },
  ],
  crumbs: [HOME_CRUMB, ABOUT_CRUMB, { name: "Why Choose Us", path: "/why-choose-us" }],
};

export const ABOUT_PAGE_LIST = [ABOUT_US, OUR_APPROACH, WHY_CHOOSE_US];
export const ABOUT_PAGES = Object.fromEntries(ABOUT_PAGE_LIST.map((page) => [page.path, page]));

// routes.js and this file must list the same pages
const mismatch = ABOUT_PATHS.length !== ABOUT_PAGE_LIST.length || ABOUT_PATHS.some((path) => !ABOUT_PAGES[path]);
if (mismatch) throw new Error("seo/routes.js ABOUT_PATHS and seo/about.js disagree");
