// Paths of the SEO pages (content in ./content.js). Only the paths live here, so the
// main bundle can register the routes without loading the page content.
// content.js throws at build time if the two lists ever disagree.
export const SEO_PATHS = [
  "/tuition-services",
  "/areas-we-serve",
  "/maths-home-tuition-bangalore",
  "/physics-home-tuition-bangalore",
  "/chemistry-home-tuition-bangalore",
  "/biology-home-tuition-bangalore",
  "/english-tuition-bangalore",
  "/science-tuition-bangalore",
  "/social-science-tuition-bangalore",
  "/hindi-tuition-bangalore",
  "/kannada-tuition-bangalore",
  "/accounts-tuition-bangalore",
  "/economics-tuition-bangalore",
  "/business-studies-tuition-bangalore",
  "/class-10-tuition-bangalore",
  "/class-12-tuition-bangalore",
  "/online-tuition-bangalore",
  "/home-tuition-whitefield",
  "/home-tuition-marathahalli",
  "/home-tuition-electronic-city",
  "/home-tuition-hsr-layout",
  "/home-tuition-indiranagar",
  "/home-tuition-koramangala",
  "/home-tuition-sarjapur-road",
  "/home-tuition-jayanagar",
  "/home-tuition-bellandur",
  "/home-tuition-yelahanka",
];

// Pages of the Boards menu (content in ./boards.js): one for each board, and the page
// that compares them.
export const BOARDS_HUB_PATH = "/boards";
export const BOARD_PATHS = [
  "/cbse-tuition-bangalore",
  "/icse-tuition-bangalore",
  "/igcse-tuition-bangalore",
  "/ib-tuition-bangalore",
  "/karnataka-state-board-tuition-bangalore",
  "/nios-tuition-bangalore",
];

// Pages of the About Us menu (content in ./about.js), each with its own design
export const ABOUT_PATHS = ["/about-us", "/our-approach", "/why-choose-us"];

// Pages of the Tutors menu, for tutors who want to teach with us (content in ./tutors.js)
export const TUTOR_PATHS = ["/become-a-tutor", "/tutor-benefits", "/tutor-faqs"];

// Pages of the Parents menu (content in ./parents.js), each with its own design. Online Tuition
// is in the menu too: it stays a page of ./content.js (/online-tuition-bangalore), with a design
// of its own.
export const PARENT_PATHS = ["/find-a-tutor", "/home-tuition-bangalore", "/how-it-works", "/plans-and-fees", "/parent-faqs"];
export const ONLINE_TUITION_PATH = "/online-tuition-bangalore";

// The areas page: its text is in ./content.js, its design (a 3D model of the city) in pages/AreasPage.jsx
export const AREAS_PATH = "/areas-we-serve";

// Pages of the Contact menu (content in ./contact.js), each with its own design
export const CONTACT_PATHS = ["/contact-details", "/general-enquiry"];

// Other public pages that are prerendered, so search engines and AI assistants that don't run
// JavaScript can read them too
export const INFO_PATHS = ["/testimonials", "/privacy-policy", "/disclaimer"];
// When their text last changed, for sitemap.xml. Change the date when you change the page.
export const INFO_UPDATED = { "/testimonials": "2026-12-19", "/privacy-policy": "2026-12-15", "/disclaimer": "2026-12-14" };

// The Mumbai site: the home page of mumbai.saraswatitutorial.com, which is MumbaiPage at /mumbai
// on the main site. Prerendered at /mumbai; the subdomain's home page is served from it (vercel.json).
export const MUMBAI_PATH = "/mumbai";
export const MUMBAI_URL = "https://mumbai.saraswatitutorial.com/";
export const MUMBAI_UPDATED = "2026-12-16";

// Pages of the Resources menu that are prerendered too (content in ./resources.js).
// Educational Blogs is at /blogs and loads its articles from the API.
export const RESOURCE_PATHS = ["/study-tips", "/exam-preparation"];

// Links shown in the site footer
export const FOOTER_SERVICE_LINKS = [
  { path: "/maths-home-tuition-bangalore", label: "Maths Home Tuition" },
  { path: "/physics-home-tuition-bangalore", label: "Physics Home Tuition" },
  { path: "/chemistry-home-tuition-bangalore", label: "Chemistry Home Tuition" },
  { path: "/class-10-tuition-bangalore", label: "Class 10 Tuition" },
  { path: "/class-12-tuition-bangalore", label: "Class 12 Tuition" },
  { path: "/cbse-tuition-bangalore", label: "CBSE Tuition" },
  { path: "/icse-tuition-bangalore", label: "ICSE Tuition" },
  { path: "/igcse-tuition-bangalore", label: "IGCSE Tuition" },
  { path: "/ib-tuition-bangalore", label: "IB Tuition" },
  { path: "/karnataka-state-board-tuition-bangalore", label: "SSLC and PUC Tuition" },
  { path: "/nios-tuition-bangalore", label: "NIOS Tuition" },
  { path: "/boards", label: "Boards Compared" },
  { path: "/online-tuition-bangalore", label: "Online Tuition" },
];

export const FOOTER_AREA_LINKS = [
  { path: "/home-tuition-whitefield", label: "Whitefield" },
  { path: "/home-tuition-marathahalli", label: "Marathahalli" },
  { path: "/home-tuition-bellandur", label: "Bellandur" },
  { path: "/home-tuition-sarjapur-road", label: "Sarjapur Road" },
  { path: "/home-tuition-hsr-layout", label: "HSR Layout" },
  { path: "/home-tuition-koramangala", label: "Koramangala" },
  { path: "/home-tuition-indiranagar", label: "Indiranagar" },
  { path: "/home-tuition-jayanagar", label: "Jayanagar" },
  { path: "/home-tuition-electronic-city", label: "Electronic City" },
  { path: "/home-tuition-yelahanka", label: "Yelahanka" },
];

// The subjects with a 3D scene and labs (pages/SubjectPage.jsx)
export const SUBJECT_PATHS = [
  "/maths-home-tuition-bangalore",
  "/physics-home-tuition-bangalore",
  "/chemistry-home-tuition-bangalore",
  "/biology-home-tuition-bangalore",
  "/english-tuition-bangalore",
  "/science-tuition-bangalore",
  "/social-science-tuition-bangalore",
  "/hindi-tuition-bangalore",
  "/kannada-tuition-bangalore",
  "/accounts-tuition-bangalore",
  "/economics-tuition-bangalore",
  "/business-studies-tuition-bangalore",
];
