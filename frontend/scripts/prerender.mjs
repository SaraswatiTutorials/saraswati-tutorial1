// Runs after `vite build` and the SSR build of src/entry-server.jsx (see the "build"
// script in package.json). It writes:
//   dist/home.html            the home page, prerendered (served at / by vercel.json)
//   dist/<page>.html          each tuition, board, area, About Us, Tutors, Parents, Contact and Resources
//                             page, and Testimonials, Privacy Policy and Disclaimer, prerendered
//   dist/mumbai.html          the Mumbai page, also the home page of mumbai.saraswatitutorial.com
//   dist/<form>.html          the form pages (seo/forms.js): their own head tags and a <noscript>
//                             summary; the form itself loads in the browser as before
//   dist/blogs.html           the blog list, and dist/blogs/<slug>.html each article, with
//                             the text the live API had at build time
//   dist/app.html             the plain app shell for every other route and for the
//                             tnc. subdomain (unchanged behaviour)
//   dist/sitemap.xml          every public page, with blog posts from the live API
//   dist/llms.txt             a plain-text summary for AI assistants
// and checks each prerendered page: one <h1>, one canonical URL, a title, a meta
// description and valid JSON-LD. Any failure stops the build, so a broken page is
// never deployed (Vercel keeps the previous deployment). Blog pages are the exception:
// if the API or an article has a problem, that page loads in the browser as before.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const serverDir = path.join(root, "dist-ssr");

const server = await import(pathToFileURL(path.join(serverDir, "entry-server.js")).href);
const { render, renderShell, PAGE_SOURCES, INFO_PATHS, INFO_UPDATED, MUMBAI_PATH, MUMBAI_UPDATED, MUMBAI_URL, FORM_PAGES, FORM_PATHS, CONTACT_PAGE_LIST, CONTACT_PATHS, CONTACT_UPDATED, PARENT_PAGE_LIST, PARENT_PATHS, PARENTS_UPDATED, TUTOR_PAGE_LIST, TUTOR_PATHS, TUTORS_UPDATED, ABOUT_PAGE_LIST, ABOUT_PATHS, ABOUT_UPDATED, listItem, readNext, BOARDS_HUB, BOARDS_HUB_PATH, BOARDS_UPDATED, BOARD_PAGE_LIST, BOARD_PATHS, COMPARE_ROWS, RESOURCE_PAGES, RESOURCE_PATHS, RESOURCES_UPDATED, SEO_PAGE_LIST, SEO_PATHS, CONTENT_UPDATED, FEES, CONTACT, OFFER, SITE_NAME, SITE_URL, plainText, LIVE_API_BASE } = server;

const template = await fs.readFile(path.join(dist, "index.html"), "utf8");
const SEO_START = "<!-- seo:start";
const SEO_END = "<!-- seo:end -->";
const ROOT = '<div id="root"></div>';
const seoStart = template.indexOf(SEO_START);
const seoEnd = template.indexOf(SEO_END);
if (seoStart < 0 || seoEnd < seoStart || !template.includes(ROOT)) {
  throw new Error("dist/index.html is missing the seo:start / seo:end markers or the empty #root div");
}

// The board, About Us, Tutors and Parents pages have their own stylesheets. The app loads them with the page's code, so the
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

// canonical: the page's own URL, unless it belongs to another host (the Mumbai site)
function checkPage(pagePath, html, canonical = urlOf(pagePath)) {
  const problems = [];
  const expect = (ok, message) => ok || problems.push(message);
  expect(count(html, "<h1") === 1, `${count(html, "<h1")} <h1> tags`);
  expect(count(html, "<title") === 1, `${count(html, "<title")} <title> tags`);
  expect(count(html, 'name="description"') === 1, "meta description missing or repeated");
  expect(count(html, 'rel="canonical"') === 1, "canonical link missing or repeated");
  expect(html.includes(`rel="canonical" href="${canonical}"`), `canonical is not ${canonical}`);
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

async function writePage(pagePath, data = null, canonical = undefined) {
  const { html, head } = render(pagePath, data);
  // "<" is escaped, so nothing in an article can close the script tag
  const script = data ? `\n  <script>window.__PAGE_DATA__ = ${JSON.stringify(data).replace(/</g, "\\u003c")}</script>` : "";
  const page = (template.slice(0, seoStart) + head + template.slice(seoEnd + SEO_END.length))
    // A function, so "$" in the page text is never read as a replacement pattern
    // After index.css, in the order the app adds them
    .replace("</head>", () => `${stylesOf(pagePath)}\n  </head>`)
    .replace(ROOT, () => `<div id="root">${html}</div>${script}`);
  checkPage(pagePath, page, canonical);
  await fs.writeFile(fileOf(pagePath), page);
}

// A form page: its own head tags and a <noscript> summary; the form loads in the browser as before
async function writeShell(pagePath) {
  const { html, head } = renderShell(pagePath);
  const page = (template.slice(0, seoStart) + head + template.slice(seoEnd + SEO_END.length))
    .replace(ROOT, () => `${ROOT}\n  <noscript>${html}</noscript>`);
  checkPage(pagePath, page);
  await fs.writeFile(fileOf(pagePath), page);
}

const BOARD_MENU_PATHS = [BOARDS_HUB_PATH, ...BOARD_PATHS];
const pages = ["/", ...SEO_PATHS, ...BOARD_MENU_PATHS, ...RESOURCE_PATHS, ...ABOUT_PATHS, ...TUTOR_PATHS, ...PARENT_PATHS, ...CONTACT_PATHS, ...INFO_PATHS];
for (const pagePath of pages) await writePage(pagePath);
await writePage(MUMBAI_PATH, null, MUMBAI_URL);
for (const pagePath of FORM_PATHS) await writeShell(pagePath);
// "/" is served from home.html on the main domain, mumbai.html on the Mumbai subdomain and
// app.html on the tnc. subdomain
// (vercel.json), so there must be no index.html for the CDN to pick first.
await fs.rm(path.join(dist, "index.html"));
console.log(`prerender: ${pages.length + 1} pages and ${FORM_PATHS.length} form pages written`);

// 2. The blog list and every article. The live server may be asleep, so it gets time.
async function loadBlogs(tries = 3) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(`${LIVE_API_BASE}/blogs`, { signal: AbortSignal.timeout(60000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const list = await response.json();
      return (Array.isArray(list) ? list : []).filter((blog) => blog?.title && typeof blog.slug === "string" && blog.slug.trim());
    } catch (error) {
      if (attempt >= tries) {
        console.warn(`prerender: blog posts left out (${error.message})`);
        return [];
      }
    }
  }
}

// A page has one <h1>, its title. Scripts would not run in the app, so they don't here.
const articleHtml = (content = "") => String(content).replace(/<script\b[\s\S]*?(<\/script>|$)/gi, "").replace(/<(\/?)h1\b/gi, "<$1h2");

const blogs = await loadBlogs();
let articles = 0;
if (blogs.length) {
  const writeBlogPage = async (pagePath, data) => {
    try {
      await writePage(pagePath, { path: pagePath, ...data });
      return 1;
    } catch (error) {
      console.warn(`prerender: ${pagePath} will load in the browser instead (${error.message})`);
      return 0;
    }
  };
  await fs.mkdir(path.join(dist, "blogs"), { recursive: true });
  await writeBlogPage("/blogs", { blogs: blogs.map(listItem) });
  for (const blog of blogs) {
    if (!/^[a-z0-9-]+$/i.test(blog.slug)) continue;
    articles += await writeBlogPage(`/blogs/${blog.slug}`, { blog: { ...blog, content: articleHtml(blog.content) }, more: readNext(blog, blogs).map(listItem) });
  }
}
console.log(`prerender: ${articles} of ${blogs.length} articles written`);

// 3. sitemap.xml: prerendered pages, other public pages, and blog posts, each with its photos
// (Google's image sitemap tags), so Google Images can find them
const xml = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const lastmodOf = (pagePath) => {
  if (RESOURCE_PATHS.includes(pagePath)) return RESOURCES_UPDATED;
  if (BOARD_MENU_PATHS.includes(pagePath)) return BOARDS_UPDATED;
  if (ABOUT_PATHS.includes(pagePath)) return ABOUT_UPDATED;
  if (TUTOR_PATHS.includes(pagePath)) return TUTORS_UPDATED;
  if (PARENT_PATHS.includes(pagePath)) return PARENTS_UPDATED;
  if (CONTACT_PATHS.includes(pagePath)) return CONTACT_UPDATED;
  if (INFO_PATHS.includes(pagePath)) return INFO_UPDATED[pagePath];
  return SEO_PAGE_LIST.find((page) => page.path === pagePath)?.updated || CONTENT_UPDATED;
};
const entries = pages.map((pagePath) => ({ loc: urlOf(pagePath), lastmod: lastmodOf(pagePath) }));
// The blog list changes when an article does: its date is the newest article's
const dayOf = (blog) => String(blog.updatedAt || blog.createdAt || "").slice(0, 10);
const newestBlog = blogs.map(dayOf).filter((day) => /^\d{4}-\d{2}-\d{2}$/.test(day)).sort().pop();
entries.push({ loc: urlOf("/blogs"), lastmod: newestBlog });
for (const pagePath of FORM_PATHS) entries.push({ loc: urlOf(pagePath), lastmod: FORM_PAGES[pagePath].updated });
// The Mumbai site is the home page of its own subdomain. The subdomain serves the same
// robots.txt, which points to this sitemap, so the sitemap may list it (sitemaps.org: cross submits).
entries.push({ loc: MUMBAI_URL, lastmod: MUMBAI_UPDATED });

for (const blog of blogs) {
  const lastmod = String(blog.updatedAt || blog.createdAt || "").slice(0, 10);
  entries.push({ loc: urlOf(`/blogs/${encodeURIComponent(blog.slug.trim())}`), lastmod: /^\d{4}-\d{2}-\d{2}$/.test(lastmod) ? lastmod : undefined });
}

// The photos in a page's HTML: not the logos, nor the small pictures of the menus (files in public/
// and menu-*), nor pictures inside the HTML itself (data:)
async function photosOf(loc) {
  const pagePath = loc === MUMBAI_URL ? MUMBAI_PATH : new URL(loc).pathname;
  const html = await fs.readFile(fileOf(pagePath), "utf8").catch(() => "");
  const sources = [...html.matchAll(/<img\b[^>]*?\ssrc="([^"]+)"/g)].map(([, src]) => src.replace(/&amp;/g, "&"));
  const photos = sources.filter((src) => (src.startsWith("/assets/") && !src.startsWith("/assets/menu-")) || src.startsWith("https://res.cloudinary.com/"));
  return [...new Set(photos)].map((src) => new URL(src, SITE_URL).href);
}
for (const entry of entries) entry.photos = await photosOf(entry.loc);

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries
  .map((entry) => `  <url>\n    <loc>${xml(entry.loc)}</loc>${entry.lastmod ? `\n    <lastmod>${entry.lastmod}</lastmod>` : ""}${entry.photos.map((photo) => `\n    <image:image><image:loc>${xml(photo)}</image:loc></image:image>`).join("")}\n  </url>`)
  .join("\n")}
</urlset>
`;
await fs.writeFile(path.join(dist, "sitemap.xml"), sitemap);
console.log(`prerender: sitemap.xml with ${entries.length} URLs (${blogs.length} blog posts, ${entries.reduce((sum, entry) => sum + entry.photos.length, 0)} photos)`);

// 4. llms.txt (https://llmstxt.org): who we are and where the facts live
const byKind = (...kinds) => SEO_PAGE_LIST.filter((page) => kinds.includes(page.kind));
const linkLine = (page) => `- [${[page.h1].flat().join(" ")}](${urlOf(page.path)}): ${plainText(page.description)}`;
const compareRows = COMPARE_ROWS.map((row) => `| ${[row.label, ...BOARD_PAGE_LIST.map((board) => row.values[board.id])].join(" | ")} |`);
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

${SEO_PAGE_LIST.filter((page) => page.path === "/tuition-services").map(linkLine).join("\n")}
${byKind("mode", "class", "subject").map(linkLine).join("\n")}

## School boards

${[BOARDS_HUB, ...BOARD_PAGE_LIST].map(linkLine).join("\n")}

| | ${BOARD_PAGE_LIST.map((board) => board.name).join(" | ")} |
|${" --- |".repeat(BOARD_PAGE_LIST.length + 1)}
${compareRows.join("\n")}

(Fees are the lowest monthly fee for one Class 10 student.)

## Areas served in Bangalore

${byKind("area").map(linkLine).join("\n")}

## Resources for students and parents

${RESOURCE_PATHS.map((pagePath) => linkLine(RESOURCE_PAGES[pagePath])).join("\n")}
- [Educational Blogs](${SITE_URL}/blogs): articles for parents and students

## About and contact

${ABOUT_PAGE_LIST.map((page) => `- [${page.linkLabel}](${urlOf(page.path)}): ${plainText(page.description)}`).join("\n")}
${byKind("hub").filter((page) => page.path !== "/tuition-services").map(linkLine).join("\n")}
${CONTACT_PAGE_LIST.map((page) => `- [${page.linkLabel}](${urlOf(page.path)}): ${plainText(page.description)}`).join("\n")}
- [Parent enquiry form](${SITE_URL}/parent-enquiry): request a tutor for a student
- [Tutor verification](${SITE_URL}/tutor-verification): tutors apply to join the panel
- [Testimonials](${SITE_URL}/testimonials): what parents and students say, in their own words

## For parents

${PARENT_PAGE_LIST.map((page) => `- [${page.linkLabel}](${urlOf(page.path)}): ${plainText(page.description)}`).join("\n")}

## For tutors

${TUTOR_PAGE_LIST.map((page) => `- [${page.linkLabel}](${urlOf(page.path)}): ${plainText(page.description)}`).join("\n")}

## Optional

${blogs.map((blog) => `- [${blog.title.trim()}](${urlOf(`/blogs/${blog.slug}`)})`).join("\n")}
- [Terms & Conditions](${SITE_URL}/terms-conditions)
- [Privacy Policy](${SITE_URL}/privacy-policy)
- [Disclaimer](${SITE_URL}/disclaimer)
`;
await fs.writeFile(path.join(dist, "llms.txt"), llms);
console.log("prerender: llms.txt written");

// The server bundle was only needed for this script
await fs.rm(serverDir, { recursive: true, force: true });
