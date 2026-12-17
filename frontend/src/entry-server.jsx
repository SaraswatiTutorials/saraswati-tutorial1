// Build-time rendering of the public marketing pages (used only by scripts/prerender.mjs).
// The browser never loads this file: main.jsx starts the app as before and replaces
// the prerendered HTML with the live page.
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { ThemeProvider } from "./context/ThemeContext";
import { APP_SHELL_CLASS } from "./appShell";
import HomePage from "./pages/HomePage";
import SeoPage from "./pages/SeoPage";
import StudyTips from "./pages/StudyTips";
import ExamPreparation from "./pages/ExamPreparation";
import AboutUsPage from "./pages/about/AboutUsPage";
import OurApproachPage from "./pages/about/OurApproachPage";
import WhyChooseUsPage from "./pages/about/WhyChooseUsPage";
import CbsePage from "./pages/boards/CbsePage";
import IcsePage from "./pages/boards/IcsePage";
import IgcsePage from "./pages/boards/IgcsePage";
import IbPage from "./pages/boards/IbPage";
import KarnatakaPage from "./pages/boards/KarnatakaPage";
import NiosPage from "./pages/boards/NiosPage";
import { SiteDefaults } from "./components/seo/Seo";
import { CONTENT_UPDATED, FEES, SEO_PAGE_LIST } from "./seo/content";
import { BOARDS_UPDATED, BOARD_PAGE_LIST } from "./seo/boards";
import { RESOURCE_PAGES, RESOURCES_UPDATED } from "./seo/resources";
import { ABOUT_PAGE_LIST, ABOUT_UPDATED } from "./seo/about";
import { ABOUT_PATHS, BOARD_PATHS, RESOURCE_PATHS, SEO_PATHS } from "./seo/routes";
import { CONTACT, OFFER, SITE_NAME, SITE_URL } from "./seo/site";
import { plainText } from "./components/seo/RichText";
import { LIVE_API_BASE } from "./config";

export { ABOUT_PAGE_LIST, ABOUT_PATHS, ABOUT_UPDATED, BOARDS_UPDATED, BOARD_PAGE_LIST, BOARD_PATHS, CONTENT_UPDATED, FEES, RESOURCE_PAGES, RESOURCE_PATHS, RESOURCES_UPDATED, SEO_PAGE_LIST, SEO_PATHS, CONTACT, OFFER, SITE_NAME, SITE_URL, plainText, LIVE_API_BASE };

const PAGES = {
  "/": HomePage,
  "/study-tips": StudyTips,
  "/exam-preparation": ExamPreparation,
  "/cbse-tuition-bangalore": CbsePage,
  "/icse-tuition-bangalore": IcsePage,
  "/igcse-tuition-bangalore": IgcsePage,
  "/ib-tuition-bangalore": IbPage,
  "/karnataka-state-board-tuition-bangalore": KarnatakaPage,
  "/nios-tuition-bangalore": NiosPage,
  "/about-us": AboutUsPage,
  "/our-approach": OurApproachPage,
  "/why-choose-us": WhyChooseUsPage,
};
const unbuilt = [...BOARD_PATHS, ...ABOUT_PATHS].filter((path) => !PAGES[path]);
if (unbuilt.length) throw new Error(`entry-server.jsx has no page for ${unbuilt.join(", ")}`);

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
};

// Returns the page's HTML and its <head> tags (title, meta, canonical, JSON-LD).
export function render(path) {
  const Page = PAGES[path] || SeoPage;
  const helmetContext = {};
  const html = renderToString(
    <HelmetProvider context={helmetContext}>
      <StaticRouter location={path}>
        <ThemeProvider>
          <div className={APP_SHELL_CLASS}>
            <SiteDefaults />
            <Page />
          </div>
        </ThemeProvider>
      </StaticRouter>
    </HelmetProvider>
  );
  const { helmet } = helmetContext;
  const head = [helmet.title, helmet.meta, helmet.link, helmet.script].map((part) => part.toString()).join("\n    ");
  return { html, head };
}
