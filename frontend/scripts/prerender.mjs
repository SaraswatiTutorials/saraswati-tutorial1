// Runs after `vite build` and the SSR build of src/entry-server.jsx (see the "build"
// script in package.json). It writes:
//   dist/home.html            the home page, prerendered (served at / by vercel.json)
//   dist/<page>.html          each tuition, board, area, About and Resources page, prerendered
//   dist/app.html             the plain app shell for every other route and for the
//                             mumbai. and tnc. subdomains (unchanged behaviour)
//   dist/sitemap.xml          every public page, with blog posts from the live API
//   dist/llms.txt             a plain-text summary for AI assistants
// and checks each prerendered page: one <h1>, one canonical URL, a title, a meta
// description and valid JSON-LD. Any failure stops the build, so a broken page is
// never deployed (Vercel keeps the previous deployment).
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const serverDir = path.join(root, "dist-ssr");

const server = await import(pathToFileURL(path.join(serverDir, "entry-server.js")).href);
const { render, PAGE_SOURCES, ABOUT_PAGE_LIST, ABOUT_PATHS, ABOUT_UPDATED, BOARDS_UPDATED, BOARD_PAGE_LIST, BOARD_PATHS, RESOURCE_PAGES, RESOURCE_PATHS, RESOURCES_UPDATED, SEO_PAGE_LIST, SEO_PATHS, CONTENT_UPDATED, FEES, CONTACT, OFFER, SITE_NAME, SITE_URL, plainText, LIVE_API_BASE } = server;

const template = await fs.readFile(path.join(dist, "index.html"), "utf8");
const SEO_START = "<!-- seo:start";
const SEO_END = "<!-- seo:end -->";
const ROOT = '<div id="root"></div>';
const seoStart = template.indexOf(SEO_START);
const seoEnd = template.indexOf(SEO_END);
if (seoStart < 0 || seoEnd < seoStart || !template.includes(ROOT)) {
  throw new Error("dist/index.html is missing the seo:start / seo:end markers or the empty #root div");
}

// The board and About Us pages have their own stylesheets. The app loads them with the page's code, so the
// prerendered HTML has to link them itself, or it would show without its design at first.
const manifestDir = path.join(dist, ".vite");
const manifest = JSON.parse(await fs.readFile(path.join(manifestDir, "manifest.json"), "utf8"));
await fs.rm(manifestDir, { recursive: true, force: true });
const entry = Object.values(manifest).find((chunk) => chunk.isEntry);
function stylesOf(pagePath) {
  if (!PAGE_SOURCES[pagePath]) return "";
  const chunk = manifest[PAGE_SOURCES[pagePath]];
  const files = (chunk?.css || []).filter((file) => !entry.css?.includes(file));
  if (!files.length) throw new Error(`No stylesheet found for ${pagePath}`);
  return files.map((file) => `\n    <link rel="stylesheet" crossorigin href="/${file}">`).join("");
}

const urlOf = (pagePath) => (pagePath === "/" ? `${SITE_URL}/` : `${SITE_URL}${pagePath}`);
const fileOf = (pagePath) => path.join(dist, pagePath === "/" ? "home.html" : `${pagePath.slice(1)}.html`);
const count = (text, needle) => text.split(needle).length - 1;

function checkPage(pagePath, html) {
  const problems = [];
  const expect = (ok, message) => ok || problems.push(message);
  expect(count(html, "<h1") === 1, `${count(html, "<h1")} <h1> tags`);
  expect(count(html, "<title") === 1, `${count(html, "<title")} <title> tags`);
  expect(count(html, 'name="description"') === 1, "meta description missing or repeated");
  expect(count(html, 'rel="canonical"') === 1, "canonical link missing or repeated");
  expect(html.includes(`rel="canonical" href="${urlOf(pagePath)}"`), `canonical is not ${urlOf(pagePath)}`);
  expect(!html.includes('name="robots" content="noindex'), "page is noindex");
  const scripts = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
  expect(scripts.length > 0, "no JSON-LD");
  for (const [, json] of scripts) {
    try {
      JSON.parse(json);
    } catch (error) {
      problems.push(`invalid JSON-LD: ${error.message}`);
    }
  }
  if (problems.length) throw new Error(`Prerendered ${pagePath} failed checks:\n  - ${problems.join("\n  - ")}`);
}

// 1. The plain shell for client-rendered routes, then the prerendered pages
await fs.writeFile(path.join(dist, "app.html"), template);

const pages = ["/", ...SEO_PATHS, ...BOARD_PATHS, ...RESOURCE_PATHS, ...ABOUT_PATHS];
for (const pagePath of pages) {
  const { html, head } = render(pagePath);
  const page = (template.slice(0, seoStart) + head + template.slice(seoEnd + SEO_END.length))
    // After index.css, in the order the app adds them
    .replace("</head>", () => `${stylesOf(pagePath)}\n  </head>`)
    // A function, so "$" in the page text is never read as a replacement pattern
    .replace(ROOT, () => `<div id="root">${html}</div>`);
  checkPage(pagePath, page);
  await fs.writeFile(fileOf(pagePath), page);
}
// "/" is served from home.html on the main domain and app.html on the subdomains
// (vercel.json), so there must be no index.html for the CDN to pick first.
await fs.rm(path.join(dist, "index.html"));
console.log(`prerender: ${pages.length} pages written`);

// 2. sitemap.xml: prerendered pages, other public pages, and blog posts
const xml = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const lastmodOf = (pagePath) => {
  if (RESOURCE_PATHS.includes(pagePath)) return RESOURCES_UPDATED;
  if (ABOUT_PATHS.includes(pagePath)) return ABOUT_UPDATED;
  return BOARD_PATHS.includes(pagePath) ? BOARDS_UPDATED : CONTENT_UPDATED;
};
const entries = pages.map((pagePath) => ({ loc: urlOf(pagePath), lastmod: lastmodOf(pagePath) }));
for (const pagePath of ["/parent-enquiry", "/tutor-verification", "/blogs", "/testimonials", "/terms-conditions", "/privacy-policy", "/disclaimer"]) {
  entries.push({ loc: urlOf(pagePath) });
}

let blogs = [];
try {
  const response = await fetch(`${LIVE_API_BASE}/blogs`, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const list = await response.json();
  blogs = (Array.isArray(list) ? list : []).filter((blog) => blog && typeof blog.slug === "string" && blog.slug.trim());
  for (const blog of blogs) {
    const lastmod = String(blog.updatedAt || blog.createdAt || "").slice(0, 10);
    entries.push({ loc: urlOf(`/blogs/${encodeURIComponent(blog.slug.trim())}`), lastmod: /^\d{4}-\d{2}-\d{2}$/.test(lastmod) ? lastmod : undefined });
  }
} catch (error) {
  // The blog list is optional: the sitemap is still complete for every other page
  console.warn(`prerender: blog posts left out of sitemap.xml (${error.message})`);
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map((entry) => `  <url>\n    <loc>${xml(entry.loc)}</loc>${entry.lastmod ? `\n    <lastmod>${entry.lastmod}</lastmod>` : ""}\n  </url>`)
  .join("\n")}
</urlset>
`;
await fs.writeFile(path.join(dist, "sitemap.xml"), sitemap);
console.log(`prerender: sitemap.xml with ${entries.length} URLs (${blogs.length} blog posts)`);

// 3. llms.txt (https://llmstxt.org): who we are and where the facts live
const byKind = (...kinds) => SEO_PAGE_LIST.filter((page) => kinds.includes(page.kind));
const linkLine = (page) => `- [${page.heading || page.h1}](${urlOf(page.path)}): ${plainText(page.description)}`;
const llms = `# ${SITE_NAME}

> ${SITE_NAME} arranges verified private tutors for one-to-one home tuition and online tuition in Bangalore (Bengaluru) and Mumbai, for ${OFFER.classes.toLowerCase()} across ${OFFER.boards.join(", ")}.

How it works: parents share the student's class, board, subjects, locality and preferred timings (and, if they wish, a tutor's language, teaching style or gender). ${SITE_NAME} shortlists tutors who teach that subject and board and can reach the family's home, sends up to three tutor profiles, and arranges a demo class before regular classes start. Attendance and the topics covered are logged in a Parents Portal.

Key facts:
- Website: ${SITE_URL}/
- Classes: ${OFFER.classes}
- Boards: ${OFFER.boards.join(", ")}
- Modes: ${OFFER.modes.join("; ")}
- Schedules: ${OFFER.schedules}
- Plans: Foundation (tutors with 0 to 2 years' experience, Class 6 and above), Advance Growth (2 to 5 years), Elite Mentor (5 to 12 years)
- Monthly fees (home tuition, CBSE / ICSE / State Board): from ${FEES.primary} for Classes 1 to 5, ${FEES.class10} for Class 10, ${FEES.class12} for Class 12. Online classes cost about 30% less; IGCSE and IB cost more. Current fees for any class: ${SITE_URL}/#plans
- Busiest Bangalore areas: Marathahalli, Whitefield, Bellandur, Sarjapur Road; also HSR Layout, Koramangala, Indiranagar, Jayanagar, Electronic City, Yelahanka and more
- Contact: ${CONTACT.phones.map((phone) => phone.label).join(", ")} (phone and WhatsApp), ${CONTACT.email}
- Request a tutor: ${SITE_URL}/parent-enquiry
- Mumbai: https://mumbai.saraswatitutorial.com/

## Tuition services in Bangalore

${[...byKind("subject", "class"), ...BOARD_PAGE_LIST, ...byKind("mode")].map(linkLine).join("\n")}

## Areas served in Bangalore

${byKind("area").map(linkLine).join("\n")}

## Resources for students and parents

${RESOURCE_PATHS.map((pagePath) => linkLine(RESOURCE_PAGES[pagePath])).join("\n")}
- [Educational Blogs](${SITE_URL}/blogs): articles for parents and students

## About and contact

${byKind("about", "hub").map(linkLine).join("\n")}
${ABOUT_PAGE_LIST.map((page) => `- [${page.linkLabel}](${urlOf(page.path)}): ${plainText(page.description)}`).join("\n")}
- [Parent enquiry form](${SITE_URL}/parent-enquiry): request a tutor for a student
- [Tutor verification](${SITE_URL}/tutor-verification): tutors apply to join the panel

## Optional

- [Terms & Conditions](${SITE_URL}/terms-conditions)
- [Privacy Policy](${SITE_URL}/privacy-policy)
- [Disclaimer](${SITE_URL}/disclaimer)
`;
await fs.writeFile(path.join(dist, "llms.txt"), llms);
console.log("prerender: llms.txt written");

// The server bundle was only needed for this script
await fs.rm(serverDir, { recursive: true, force: true });
