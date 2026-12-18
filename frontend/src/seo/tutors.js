// Content of the Tutors menu: pages for tutors who want to teach with us. Rendered by
// pages/tutors/ (one design for each page) and prerendered at build time like the other public pages.
// Facts here come from the tutor registration form (data/tutorFormOptions.js) and the
// tutor dashboard. The lowest pay, ₹10,000 a month, is from the Saraswati Tutorials team.
import { CONTACT } from "./site.js";
import { TUTOR_PATHS } from "./routes.js";
import { TUTOR_LINKS } from "../components/tutors/links.js";

export const TUTORS_UPDATED = "2026-12-18";

const HOME_CRUMB = { name: "Home", path: "/" };
const PHONES = CONTACT.phones.map((phone) => phone.label).join(" or ");

const BECOME = {
  path: "/become-a-tutor",
  title: "Become a Home Tutor in Bangalore or Mumbai | Saraswati Tutorials",
  description: "Join Saraswati Tutorials as a home or online tutor in Bangalore or Mumbai. Who can apply, what you need, and the three steps to register.",
  h1: "Become a Tutor with Saraswati Tutorials",
  intro: "We match private tutors with families for one-to-one classes, at the student's home or online, in Bangalore and Mumbai. Register once, and we contact you when a family near you needs your subjects.",
  photo: "tutor-board",
  who: {
    heading: "Who can apply",
    list: [
      "School teachers and college lecturers",
      "Graduates and postgraduates who know their subjects well",
      "College students who can teach younger classes",
      "Freelancers and working professionals with a few free hours each week",
      "Freshers: you can register with no teaching experience",
    ],
  },
  // Shown as boxes to tick, with a count
  need: {
    heading: "What you need",
    list: [
      "A phone number, a WhatsApp number and an email address",
      "Your qualification, occupation and teaching experience",
      "Your location, and how far you can travel: 5, 10, 15 or 20+ km",
      "A clear profile photo",
      "An ID proof: Aadhaar, PAN, passport or another valid ID",
    ],
    // Not needed to register
    extra: "An experience certificate, if you have one",
  },
  register: {
    heading: "Register in three steps",
    steps: [
      { title: "Basic details", text: "Your name, phone, WhatsApp, email, qualification, occupation and experience." },
      { title: "Teaching areas", text: "Your city, your location, and how far you can travel to a student's home." },
      { title: "Documents", text: "Upload your photo and ID proof, then submit. Your progress is saved as you go, so you can finish later." },
    ],
  },
  after: {
    heading: "After you register",
    steps: [
      { title: "Verification", text: "Our team checks your details and documents." },
      { title: "Matching", text: "When a family needs your subjects, class and board, and lives within your travel distance, we contact you." },
      { title: "Demo class", text: "You teach a first demo class, and the family decides." },
      { title: "Regular classes", text: "You teach one-to-one, and mark attendance and test marks in your [tutor dashboard](/teacher/login)." },
    ],
  },
  faqs: [
    { q: "Do I need teaching experience?", a: "No. You can register with no experience. Families on our higher plans ask for experienced tutors, so experience helps you get more students." },
    { q: "Which cities can I teach in?", a: "Bangalore and Mumbai, at the student's home or online." },
  ],
};

const BENEFITS = {
  path: "/tutor-benefits",
  title: "Tutor Benefits | Teach with Saraswati Tutorials in Bangalore and Mumbai",
  description: "Why tutors teach with Saraswati Tutorials: students near your home, home or online classes, one-to-one teaching, and a dashboard for attendance and tests.",
  h1: "Tutor Benefits",
  intro: "What you get when you teach with Saraswati Tutorials.",
  photo: "tutor-laptop",
  why: {
    heading: "Why tutors teach with us",
    items: [
      { title: "We find the students", text: "Families come to us, and we match them with you. You spend your time teaching, not looking for students." },
      { title: "Students near you", text: "You choose how far you can travel: 5, 10, 15 or 20+ km. We match by the distance to the student's home." },
      { title: "Home or online", text: "Teach at the student's home, or online from your own home." },
      { title: "One student at a time", text: "Every class is one-to-one. There are no batches." },
      { title: "The classes you know", text: "Teach Classes 1 to 12, across CBSE, ICSE, IGCSE, IB and State Board, in the subjects you are strongest in." },
      { title: "Teaching that fits your day", text: "School teachers, college students and working professionals all teach with us. Class days and times are agreed with each family." },
      { title: "A tutor dashboard", text: "See your students, mark attendance, download attendance records, set tests and add marks." },
      { title: "Two cities", text: "We work in Bangalore and Mumbai, so there are families in many areas of both cities." },
    ],
  },
  modes: {
    heading: "At home or online: you choose",
    modes: [
      {
        id: "home",
        label: "At the student's home",
        photo: "tutor-home",
        points: ["One student, at their home", "You choose how far you travel: 5, 10, 15 or 20+ km", "Days and times are agreed with the family", "Mark attendance and tests in your tutor dashboard"],
      },
      {
        id: "online",
        label: "Online",
        photo: "tutor-online",
        points: ["One student, live, from your own home", "No travel time between classes", "Days and times are agreed with the family", "The same tutor dashboard for attendance and tests"],
      },
    ],
  },
  faqs: [],
};

const FAQS = {
  path: "/tutor-faqs",
  title: "Tutor FAQs | Teaching with Saraswati Tutorials",
  description: "Answers for tutors: who can register, documents, travel distance, online classes, how students are matched, pay, and how to log in.",
  h1: "Tutor FAQs",
  intro: `Questions tutors ask before they register. If yours isn't here, call or WhatsApp ${PHONES}.`,
  photo: "tutor-reading",
  // The questions are sorted into these, and a search box finds the rest
  topics: [
    { id: "joining", label: "Joining" },
    { id: "students", label: "Students and classes" },
    { id: "pay", label: "Pay and login" },
  ],
  faqs: [
    { topic: "joining", q: "Who can register as a tutor?", a: "School teachers, college lecturers, college students, freelancers and working professionals. Freshers can register too." },
    { topic: "joining", q: "Do I need teaching experience?", a: "No. You can register with no experience. Families on our higher plans ask for experienced tutors, so experience helps you get more students." },
    { topic: "students", q: "Which cities do you work in?", a: "Bangalore and Mumbai." },
    { topic: "joining", q: "What documents do I need?", a: "A clear profile photo and an ID proof: Aadhaar, PAN, passport or another valid ID. Add an experience certificate if you have one." },
    { topic: "students", q: "How far will I have to travel?", a: "You choose: 5, 10, 15 or 20+ km. We only match you with families within that distance." },
    { topic: "students", q: "Can I teach online only?", a: "Yes. Online classes are one-to-one too. Tell our team that you prefer online students." },
    { topic: "students", q: "How are students matched with me?", a: "By subject, class, board, timings and the distance to the student's home. You then teach a demo class, and the family decides." },
    { topic: "pay", q: "How much will I earn?", a: "A minimum of ₹10,000 a month. The exact amount depends on the student's class, subjects, board and the hours each week. Our team tells you the details for each student before classes start." },
    { topic: "joining", q: "Can I finish my registration later?", a: "Yes. Your progress is saved as you go, so you can come back and finish it." },
    { topic: "pay", q: "How do I log in after I register?", a: "Use the [tutor login](/teacher/login). Your dashboard shows your students, attendance and tests." },
    { topic: "joining", q: "What is full verification?", a: "If you started with a short form, your dashboard asks you to complete full verification: the same details and documents as the full registration." },
    { topic: "pay", q: "How do I contact you?", a: `Call or WhatsApp ${PHONES}, or email ${CONTACT.email}.` },
  ],
};

// Each page takes its name and one-line summary from the menu
export const TUTOR_PAGE_LIST = [BECOME, BENEFITS, FAQS].map((page) => {
  const link = TUTOR_LINKS.find((item) => item.to === page.path);
  return { ...page, linkLabel: link.title, menuText: link.text, crumbs: [HOME_CRUMB, { name: link.title, path: page.path }] };
});
export const TUTOR_PAGES = Object.fromEntries(TUTOR_PAGE_LIST.map((page) => [page.path, page]));

const unmatched = TUTOR_PATHS.filter((path) => !TUTOR_PAGES[path]);
if (unmatched.length || TUTOR_PAGE_LIST.length !== TUTOR_PATHS.length) {
  throw new Error(`seo/routes.js and seo/tutors.js disagree: ${unmatched.join(", ") || "different counts"}`);
}
