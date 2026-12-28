// Build-time rendering of the public marketing pages (used only by scripts/prerender.mjs).
// The browser never loads this file: main.jsx starts the app as before and replaces
// the prerendered HTML with the live page.
import { renderToString } from "react-dom/server";
import { Route, Routes, StaticRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { ThemeProvider } from "./context/ThemeContext";
import { APP_SHELL_CLASS } from "./appShell";
import HomePage from "./pages/HomePage";
import SeoPage from "./pages/SeoPage";
import SubjectPage from "./pages/SubjectPage";
import StudyTips from "./pages/StudyTips";
import ExamPreparation from "./pages/ExamPreparation";
import CbsePage from "./pages/boards/CbsePage";
import IcsePage from "./pages/boards/IcsePage";
import IgcsePage from "./pages/boards/IgcsePage";
import IbPage from "./pages/boards/IbPage";
import KarnatakaPage from "./pages/boards/KarnatakaPage";
import NiosPage from "./pages/boards/NiosPage";
import BoardsCompare from "./pages/BoardsCompare";
import AboutUsPage from "./pages/about/AboutUsPage";
import OurApproachPage from "./pages/about/OurApproachPage";
import WhyChooseUsPage from "./pages/about/WhyChooseUsPage";
import BecomeTutorPage from "./pages/tutors/BecomeTutorPage";
import TutorBenefitsPage from "./pages/tutors/TutorBenefitsPage";
import TutorFaqsPage from "./pages/tutors/TutorFaqsPage";
import FindTutorPage from "./pages/parents/FindTutorPage";
import HomeTuitionPage from "./pages/parents/HomeTuitionPage";
import OnlineTuitionPage from "./pages/parents/OnlineTuitionPage";
import HowItWorksPage from "./pages/parents/HowItWorksPage";
import PlansFeesPage from "./pages/parents/PlansFeesPage";
import ParentFaqsPage from "./pages/parents/ParentFaqsPage";
import AreasPage from "./pages/AreasPage";
import ContactDetailsPage from "./pages/contact/ContactDetailsPage";
import GeneralEnquiryPage from "./pages/contact/GeneralEnquiryPage";
import BlogPage from "./pages/BlogPage";
import BlogDetail from "./pages/BlogDetail";
import Testimonials from "./pages/Testimonials";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import Disclaimer from "./pages/Disclaimer";
import MumbaiPage from "./pages/MumbaiPage";
import Seo from "./components/seo/Seo";
import { SiteDefaults } from "./components/seo/Seo";
import { FORM_PAGES, FORM_PATHS } from "./seo/forms";
import { CONTENT_UPDATED, FEES, SEO_PAGE_LIST } from "./seo/content";
import { BOARDS_HUB, BOARDS_UPDATED, BOARD_PAGE_LIST, COMPARE_ROWS } from "./seo/boards";
import { RESOURCE_PAGES, RESOURCES_UPDATED } from "./seo/resources";
import { ABOUT_PAGE_LIST, ABOUT_UPDATED } from "./seo/about";
import { TUTOR_PAGE_LIST, TUTORS_UPDATED } from "./seo/tutors";
import { PARENT_PAGE_LIST, PARENTS_UPDATED } from "./seo/parents";
import { CONTACT_PAGE_LIST, CONTACT_UPDATED } from "./seo/contact";
import { ABOUT_PATHS, BOARDS_HUB_PATH, BOARD_PATHS, CONTACT_PATHS, INFO_PATHS, INFO_UPDATED, MUMBAI_PATH, MUMBAI_UPDATED, MUMBAI_URL, PARENT_PATHS, RESOURCE_PATHS, SEO_PATHS, SUBJECT_PATHS, TUTOR_PATHS } from "./seo/routes";
import { CONTACT, OFFER, SITE_NAME, SITE_URL, breadcrumbSchema, organizationSchema, webPageSchema } from "./seo/site";
import { plainText } from "./components/seo/RichText";
import { listItem, readNext } from "./utils/blog";
import { setServerData } from "./utils/pageData";
import { LIVE_API_BASE } from "./config";

export { INFO_PATHS, INFO_UPDATED, MUMBAI_PATH, MUMBAI_UPDATED, MUMBAI_URL, FORM_PAGES, FORM_PATHS, CONTACT_PAGE_LIST, CONTACT_PATHS, CONTACT_UPDATED, PARENT_PAGE_LIST, PARENT_PATHS, PARENTS_UPDATED, TUTOR_PAGE_LIST, TUTOR_PATHS, TUTORS_UPDATED, ABOUT_PAGE_LIST, ABOUT_PATHS, ABOUT_UPDATED, BOARDS_HUB, BOARDS_HUB_PATH, BOARDS_UPDATED, BOARD_PAGE_LIST, BOARD_PATHS, COMPARE_ROWS, listItem, readNext, CONTENT_UPDATED, FEES, RESOURCE_PAGES, RESOURCE_PATHS, RESOURCES_UPDATED, SEO_PAGE_LIST, SEO_PATHS, CONTACT, OFFER, SITE_NAME, SITE_URL, plainText, LIVE_API_BASE };

const PAGES = {
  "/": HomePage,
  "/study-tips": StudyTips,
  "/exam-preparation": ExamPreparation,
  [BOARDS_HUB_PATH]: BoardsCompare,
  "/cbse-tuition-bangalore": CbsePage,
  "/icse-tuition-bangalore": IcsePage,
  "/igcse-tuition-bangalore": IgcsePage,
  "/ib-tuition-bangalore": IbPage,
  "/karnataka-state-board-tuition-bangalore": KarnatakaPage,
  "/nios-tuition-bangalore": NiosPage,
  "/about-us": AboutUsPage,
  "/our-approach": OurApproachPage,
  "/why-choose-us": WhyChooseUsPage,
  "/become-a-tutor": BecomeTutorPage,
  "/tutor-benefits": TutorBenefitsPage,
  "/tutor-faqs": TutorFaqsPage,
  "/find-a-tutor": FindTutorPage,
  "/home-tuition-bangalore": HomeTuitionPage,
  "/online-tuition-bangalore": OnlineTuitionPage,
  "/how-it-works": HowItWorksPage,
  "/plans-and-fees": PlansFeesPage,
  "/parent-faqs": ParentFaqsPage,
  "/areas-we-serve": AreasPage,
  "/contact-details": ContactDetailsPage,
  "/general-enquiry": GeneralEnquiryPage,
  "/blogs": BlogPage,
  "/testimonials": Testimonials,
  "/privacy-policy": PrivacyPolicy,
  "/disclaimer": Disclaimer,
  [MUMBAI_PATH]: MumbaiPage,
  ...Object.fromEntries(SUBJECT_PATHS.map((path) => [path, SubjectPage])),
};
const unbuilt = [...BOARD_PATHS, ...ABOUT_PATHS, ...TUTOR_PATHS, ...PARENT_PATHS, ...CONTACT_PATHS, ...INFO_PATHS].filter((path) => !PAGES[path]);
if (unbuilt.length) throw new Error(`entry-server.jsx has no page for ${unbuilt.join(", ")}`);
const pageFor = (path) => PAGES[path] || (path.startsWith("/blogs/") ? BlogDetail : SeoPage);

// Pages with their own stylesheet, which Vite splits from index.css (see scripts/prerender.mjs)
export const PAGE_SOURCES = {
  "/cbse-tuition-bangalore": "src/pages/boards/CbsePage.jsx",
  "/icse-tuition-bangalore": "src/pages/boards/IcsePage.jsx",
  "/igcse-tuition-bangalore": "src/pages/boards/IgcsePage.jsx",
  "/ib-tuition-bangalore": "src/pages/boards/IbPage.jsx",
  "/karnataka-state-board-tuition-bangalore": "src/pages/boards/KarnatakaPage.jsx",
  "/nios-tuition-bangalore": "src/pages/boards/NiosPage.jsx",
  "/about-us": "src/pages/about/AboutUsPage.jsx",
  "/our-approach": "src/pages/about/OurApproachPage.jsx",
  "/why-choose-us": "src/pages/about/WhyChooseUsPage.jsx",
  "/become-a-tutor": "src/pages/tutors/BecomeTutorPage.jsx",
  "/tutor-benefits": "src/pages/tutors/TutorBenefitsPage.jsx",
  "/tutor-faqs": "src/pages/tutors/TutorFaqsPage.jsx",
  "/find-a-tutor": "src/pages/parents/FindTutorPage.jsx",
  "/home-tuition-bangalore": "src/pages/parents/HomeTuitionPage.jsx",
  "/online-tuition-bangalore": "src/pages/parents/OnlineTuitionPage.jsx",
  "/how-it-works": "src/pages/parents/HowItWorksPage.jsx",
  "/plans-and-fees": "src/pages/parents/PlansFeesPage.jsx",
  "/parent-faqs": "src/pages/parents/ParentFaqsPage.jsx",
  "/contact-details": "src/pages/contact/ContactDetailsPage.jsx",
  "/general-enquiry": "src/pages/contact/GeneralEnquiryPage.jsx",
  "/areas-we-serve": "src/pages/AreasPage.jsx",
  ...Object.fromEntries(SUBJECT_PATHS.map((path) => [path, "src/pages/SubjectPage.jsx"])),
};

// Returns the page's HTML and its <head> tags (title, meta, canonical, JSON-LD).
// data: what the page would load from the API (blog pages, see utils/pageData.js)
export function render(path, data = null) {
  const Page = pageFor(path);
  const helmetContext = {};
  setServerData(data);
  const html = renderToString(
    <HelmetProvider context={helmetContext}>
      <StaticRouter location={path}>
        <ThemeProvider>
          <div className={APP_SHELL_CLASS}>
            <SiteDefaults />
            <Routes>
              <Route path={path.startsWith("/blogs/") ? "/blogs/:slug" : path} element={<Page />} />
            </Routes>
          </div>
        </ThemeProvider>
      </StaticRouter>
    </HelmetProvider>
  );
  return { html, head: headOf(helmetContext) };
}

const headOf = ({ helmet }) => [helmet.title, helmet.meta, helmet.link, helmet.script].map((part) => part.toString()).join("\n    ");

// For visitors and crawlers without JavaScript: what the form is for, and where to go next
function FormSummary({ page }) {
  return (
    <main style={{ maxWidth: 640, margin: "40px auto", padding: "0 20px", fontFamily: "sans-serif", lineHeight: 1.6 }}>
      <h1>{page.h1}</h1>
      <p>{page.summary}</p>
      <p>This form needs JavaScript. Please turn it on, or call or WhatsApp us on <a href={`tel:${CONTACT.phones[0].tel}`}>{CONTACT.phones[0].label}</a>.</p>
      <ul>{page.links.map((link) => <li key={link.path}><a href={link.path}>{link.label}</a></li>)}</ul>
    </main>
  );
}

// A form page (seo/forms.js): its head tags, and its summary to put in a <noscript>. The form
// itself is not prerendered.
export function renderShell(path) {
  const page = FORM_PAGES[path];
  const helmetContext = {};
  const schema = [
    organizationSchema(),
    breadcrumbSchema([{ name: "Home", path: "/" }, { name: page.name, path }]),
    webPageSchema({ path, name: page.title, description: page.description, dateModified: page.updated }),
  ];
  renderToString(
    <HelmetProvider context={helmetContext}>
      <SiteDefaults />
      <Seo title={page.title} description={page.description} path={path} schema={schema} />
    </HelmetProvider>
  );
  return { head: headOf(helmetContext), html: renderToString(<FormSummary page={page} />) };
}
