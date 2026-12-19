// Content of the Contact menu: Contact Details and General Enquiry. Rendered by pages/contact/
// (one design for each page) and prerendered at build time like the other public pages.
// Numbers and emails are the ones in the site footer. No invented address, opening hours or
// reply times: add them here when they are known. In answers, [text](/path) becomes a link.
import { CONTACT } from "./site.js";
import { CONTACT_PATHS } from "./routes.js";
import { CONTACT_LINKS } from "../components/contact/links.js";

export const CONTACT_UPDATED = "2026-12-19";

const HOME_CRUMB = { name: "Home", path: "/" };
const [FIRST, SECOND] = CONTACT.phones;
const whatsappOf = (phone) => `https://wa.me/${phone.tel.replace(/\D/g, "")}`;

export const CITY_CONTACTS = [
  { id: "bangalore", name: "Bangalore", local: { text: "ಬೆಂಗಳೂರು", lang: "kn" }, phone: FIRST, more: SECOND, whatsapp: CONTACT.whatsapp, email: CONTACT.email, site: { href: "https://saraswatitutorial.com/", label: "saraswatitutorial.com" } },
  { id: "mumbai", name: "Mumbai", local: { text: "मुंबई", lang: "mr" }, phone: SECOND, whatsapp: whatsappOf(SECOND), email: "services@saraswatitutorial.com", site: { href: "https://mumbai.saraswatitutorial.com/", label: "mumbai.saraswatitutorial.com" } },
];
const [BANGALORE, MUMBAI] = CITY_CONTACTS;

// ─── Contact Details ───

const DETAILS = {
  path: "/contact-details",
  title: "Contact Saraswati Tutorials | Phone, WhatsApp, Email",
  description: `Call or WhatsApp Saraswati Tutorials on ${FIRST.label} in Bangalore or ${SECOND.label} in Mumbai, or email ${CONTACT.email}.`,
  h1: "Contact Details",
  intro: "Call, WhatsApp or email Saraswati Tutorials in Bangalore and Mumbai.",
  // The numbers on the telephone's keypad. led: what its display shows (16 characters a line)
  lines: [
    { key: "1", city: "bangalore", title: "Bangalore", text: "Call or WhatsApp", led: "BANGALORE" },
    { key: "2", city: "mumbai", title: "Mumbai", text: "Call or WhatsApp", led: "MUMBAI" },
    { key: "3", title: "Email", text: "For Bangalore or Mumbai", led: "EMAIL", led2: "WRITE TO US", email: true },
    { key: "4", title: "I want a tutor", text: "The parent enquiry form", led: "NEW STUDENT", led2: "ENQUIRY FORM", say: "Tell us the class, board, subjects and your area. We shortlist tutors from what you write.", to: "/parent-enquiry", action: "Open the enquiry form" },
    { key: "5", title: "My child learns with you", text: "The parent login", led: "PARENT", led2: "LOGIN", say: "Classes and attendance are in the parent login. For anything else about a running class, press 1 or 2 and talk to us.", to: "/parent/login", action: "Go to the parent login" },
    { key: "6", title: "I want to teach", text: "Register as a tutor", led: "TUTOR", led2: "REGISTRATION", say: "Fill in the tutor registration form with your subjects, boards and the areas you can reach.", to: "/tutor-verification", action: "Register as a tutor" },
    { key: "7", title: "Something else", text: "Ask any question", led: "ANY QUESTION", led2: "ASK US", say: "Write your question, then send it from your own WhatsApp or email.", to: "/general-enquiry", action: "Write your question" },
  ],
  directory: { heading: "The directory", text: "Everything in one place. Tap a number to call it." },
  ready: {
    heading: "Before you call about a tutor",
    text: "Keep four things ready, and one call is enough to start.",
    list: [
      { title: "Class", text: "And the school board: CBSE, ICSE, IGCSE, IB, State Board or NIOS." },
      { title: "Subjects", text: "One subject or several. Tell us which one is the hardest." },
      { title: "Area", text: "Your locality, so we can look for tutors who can reach you." },
      { title: "Days and times", text: "3 or 5 days a week, and the hours that suit your child." },
    ],
  },
  faqs: [
    { q: "Can I contact you on WhatsApp?", a: `Yes. Both numbers are on WhatsApp: [${FIRST.label}](${BANGALORE.whatsapp}) for Bangalore and [${SECOND.label}](${MUMBAI.whatsapp}) for Mumbai.` },
    { q: "Is there a separate number for Mumbai?", a: `Yes. For Mumbai, call or WhatsApp ${SECOND.label} or write to ${MUMBAI.email}. Our [Mumbai site](${MUMBAI.site.href}) has the areas we serve there.` },
    { q: "I am a tutor. How do I reach you?", a: `Use the same numbers and email. To join us, fill in the [tutor registration form](/tutor-verification). The [Tutor FAQs](/tutor-faqs) answer most questions before you register.` },
    { q: "Can I write instead of calling?", a: `Yes. Email ${BANGALORE.email} for Bangalore or ${MUMBAI.email} for Mumbai, or use the [General Enquiry](/general-enquiry) page: it writes the message for you to send from your own WhatsApp or email.` },
  ],
};

// ─── General Enquiry ───

const ENQUIRY = {
  path: "/general-enquiry",
  title: "General Enquiry | Ask Saraswati Tutorials a Question",
  description: "Ask Saraswati Tutorials a question about fees, subjects, online classes, areas or teaching with us. Pick a topic, write it, and send it on WhatsApp or email.",
  h1: "General Enquiry",
  intro: "Pick a coach for your topic, write your question, and send it from your own WhatsApp or email.",
  // One coach of the train for each topic. coach: the word on the coach. about: in the message.
  // trains: pages that may answer it at once (board: at most 18 capitals on the flap board).
  topics: [
    { id: "fees", coach: "Fees", about: "Fees and plans", hint: "For example: What is the monthly fee for Class 8 maths, 3 days a week?", trains: [{ board: "PLANS AND FEES", text: "Work out your monthly fee", to: "/plans-and-fees" }, { board: "HOW IT WORKS", text: "What you pay, and when", to: "/how-it-works" }, { board: "PARENT FAQS", text: "Short answers about fees", to: "/parent-faqs" }] },
    { id: "subjects", coach: "Subjects", about: "Classes and subjects", hint: "For example: Do you have a Kannada tutor for Class 5?", trains: [{ board: "TUITION SERVICES", text: "Every subject and class", to: "/tuition-services" }, { board: "BOARDS COMPARED", text: "CBSE, ICSE, IB and more", to: "/boards" }, { board: "PARENT FAQS", text: "Answers for parents", to: "/parent-faqs" }] },
    { id: "online", coach: "Online", about: "Online classes", hint: "For example: What do we need at home for online classes?", trains: [{ board: "ONLINE TUITION", text: "How the video classes run", to: "/online-tuition-bangalore" }, { board: "PLANS AND FEES", text: "Online fees", to: "/plans-and-fees" }, { board: "PARENT FAQS", text: "Answers for parents", to: "/parent-faqs" }] },
    { id: "areas", coach: "Areas", about: "Areas you serve", hint: "For example: Do you have tutors near Hoodi?", trains: [{ board: "AREAS WE SERVE", text: "Where our tutors teach", to: "/areas-we-serve" }, { board: "HOME TUITION", text: "A tutor at your home", to: "/home-tuition-bangalore" }, { board: "ONLINE TUITION", text: "If no tutor is near you", to: "/online-tuition-bangalore" }] },
    { id: "classes", coach: "My classes", about: "Classes we already have with you", hint: "For example: We are travelling next week. Can the classes be moved?", trains: [{ board: "PARENT LOGIN", text: "Classes and attendance", to: "/parent/login" }, { board: "PARENT FAQS", text: "Missed classes, tests, tutors", to: "/parent-faqs" }, { board: "CONTACT DETAILS", text: "Call us about today's class", to: "/contact-details" }] },
    { id: "teach", coach: "Teaching", about: "Teaching with you", hint: "For example: I teach physics for Class 11 and 12. How do I join?", trains: [{ board: "BECOME A TUTOR", text: "Who can apply, and how", to: "/become-a-tutor" }, { board: "TUTOR BENEFITS", text: "What you get", to: "/tutor-benefits" }, { board: "TUTOR FAQS", text: "Answers before you register", to: "/tutor-faqs" }] },
    { id: "other", coach: "Other", about: "Something else", hint: "Write your question here.", trains: [{ board: "ABOUT US", text: "Who we are", to: "/about-us" }, { board: "OUR APPROACH", text: "How we work, step by step", to: "/our-approach" }, { board: "CONTACT DETAILS", text: "Phone, WhatsApp and email", to: "/contact-details" }] },
  ],
  people: ["Parent", "Student", "Tutor", "Someone else"],
  counters: {
    heading: "Other counters",
    list: [
      { title: "Want a tutor?", text: "The enquiry form asks for the class, board, subjects and area, so we can shortlist tutors.", to: "/parent-enquiry", action: "Request a tutor" },
      { title: "Rather talk?", text: `Call ${FIRST.label} for Bangalore or ${SECOND.label} for Mumbai.`, to: "/contact-details", action: "See all contact details" },
      { title: "Want to teach?", text: "Register with your subjects, boards and the areas you can reach.", to: "/tutor-verification", action: "Register as a tutor" },
    ],
  },
  faqs: [
    { q: "What happens to my question?", a: "Your WhatsApp or email app opens with the question already written. It reaches us only when you press send there. This page does not save what you type." },
    { q: "Which number does it go to?", a: `For Bangalore, WhatsApp ${FIRST.label} or ${BANGALORE.email}. For Mumbai, WhatsApp ${SECOND.label} or ${MUMBAI.email}.` },
    { q: "I want a tutor. Should I ask here?", a: "You can, but the [parent enquiry form](/parent-enquiry) is better: it asks for everything we need to shortlist tutors." },
  ],
};

// Each page takes its name and one-line summary from the menu
export const CONTACT_PAGE_LIST = [DETAILS, ENQUIRY].map((page) => {
  const link = CONTACT_LINKS.find((item) => item.to === page.path);
  return { ...page, linkLabel: link.title, menuText: link.text, crumbs: [HOME_CRUMB, { name: link.title, path: page.path }] };
});
export const CONTACT_PAGES = Object.fromEntries(CONTACT_PAGE_LIST.map((page) => [page.path, page]));

const unmatched = CONTACT_PATHS.filter((path) => !CONTACT_PAGES[path]);
if (unmatched.length || CONTACT_PAGE_LIST.length !== CONTACT_PATHS.length) {
  throw new Error(`seo/routes.js and seo/contact.js disagree: ${unmatched.join(", ") || "different counts"}`);
}
