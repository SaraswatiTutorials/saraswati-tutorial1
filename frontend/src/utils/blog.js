// Shared by the blog list and the article page
export const stripHtml = (html = "") =>
  html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();

export const readMinutes = (content = "") => Math.max(1, Math.ceil(stripHtml(content).split(" ").filter(Boolean).length / 200));

export function formatBlogDate(value, month = "short") {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "";
  // Always Indian time, so the prerendered page and the browser show the same day
  return date.toLocaleDateString("en-IN", { day: "numeric", month, year: "numeric", timeZone: "Asia/Kolkata" });
}

export function getExcerpt(content = "", length = 180) {
  const text = stripHtml(content);
  return text.length <= length ? text : `${text.slice(0, length).replace(/\s+\S*$/, "")}...`;
}

// For lists. Prerendered pages carry a short version of each post (see listItem) without
// its full text.
export const minutesOf = (blog) => blog.minutes || readMinutes(blog.content);
export const excerptOf = (blog) => blog.excerpt || getExcerpt(blog.content, 230);
export const listItem = ({ _id, slug, title, author, createdAt, content }) => ({ _id, slug, title, author, createdAt, minutes: readMinutes(content), excerpt: getExcerpt(content, 230) });

// Three posts to read after this one, from the same topic first
export function readNext(blog, allBlogs) {
  const others = allBlogs.filter((item) => item.slug !== blog.slug);
  const same = others.filter((item) => topicOf(item) === topicOf(blog));
  return [...same, ...others.filter((item) => !same.includes(item))].slice(0, 3);
}

export const blogPath = (blog) => `/blogs/${blog.slug || blog._id}`;

// Posts have no topic of their own, so it is read from the title. First match wins.
export const BLOG_TOPICS = [
  { id: "tutors", label: "Choosing a tutor", match: /how to (choose|find)|choosing|finding|hiring|checklist|near me|agenc|best home tut|top 10/i },
  { id: "exams", label: "Board exams", match: /exam|cbse|icse|sslc|puc|\bboards?\b|class 1[0-2]|neet|jee/i },
  { id: "habits", label: "Study habits", match: /habit|discipline|focus|consisten|confidence|fear|weak|gap|foundation|stud(y|ies)\b/i },
  { id: "parents", label: "For parents", match: /./ },
];
export const topicOf = (blog) => BLOG_TOPICS.find((topic) => topic.match.test(blog?.title || "")) || BLOG_TOPICS[BLOG_TOPICS.length - 1];

// Covers are uploaded at full size (several MB). Cloudinary resizes them on request.
export function coverUrl(url, width) {
  return typeof url === "string" && url.includes("res.cloudinary.com") && url.includes("/image/upload/v")
    ? url.replace("/image/upload/v", `/image/upload/f_auto,q_auto,c_limit,w_${width}/v`)
    : url;
}
