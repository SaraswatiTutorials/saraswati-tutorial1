// Shared by the blog list and the article page
export const stripHtml = (html = "") =>
  html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();

export const readMinutes = (content = "") => Math.max(1, Math.ceil(stripHtml(content).split(" ").filter(Boolean).length / 200));

export function formatBlogDate(value, month = "short") {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", { day: "numeric", month, year: "numeric" });
}

export function getExcerpt(content = "", length = 180) {
  const text = stripHtml(content);
  return text.length <= length ? text : `${text.slice(0, length).replace(/\s+\S*$/, "")}...`;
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
