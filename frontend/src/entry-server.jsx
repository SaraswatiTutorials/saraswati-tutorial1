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
import { SiteDefaults } from "./components/seo/Seo";
import { CONTENT_UPDATED, FEES, SEO_PAGE_LIST } from "./seo/content";
import { RESOURCE_PAGES, RESOURCES_UPDATED } from "./seo/resources";
import { RESOURCE_PATHS, SEO_PATHS } from "./seo/routes";
import { CONTACT, OFFER, SITE_NAME, SITE_URL } from "./seo/site";
import { plainText } from "./components/seo/RichText";
import { LIVE_API_BASE } from "./config";

export { CONTENT_UPDATED, FEES, RESOURCE_PAGES, RESOURCE_PATHS, RESOURCES_UPDATED, SEO_PAGE_LIST, SEO_PATHS, CONTACT, OFFER, SITE_NAME, SITE_URL, plainText, LIVE_API_BASE };

const PAGES = { "/": HomePage, "/study-tips": StudyTips, "/exam-preparation": ExamPreparation };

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
