import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Seo from "../components/seo/Seo";
import Doodle from "../components/resources/Doodle";
import { DeskCover, DeskHero, DeskPage, DeskTabs, Photo } from "../components/resources/Desk";
import { PHOTOS } from "../components/resources/photos";
import { API_BASE } from "../config";
import { BLOG_TOPICS, blogPath, excerptOf, formatBlogDate, minutesOf, stripHtml, topicOf } from "../utils/blog";
import { pageData } from "../utils/pageData";
import { absoluteUrl, breadcrumbSchema, organizationSchema } from "../seo/site";

// Resources > Educational Blogs. Articles are written in the blog editor (/admin/blogs)
// and listed here like the index page of a school notebook.
const PAGE_SIZE = 12;

const SCHEMA = [
  organizationSchema(),
  breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Educational Blogs", path: "/blogs" }]),
  { "@context": "https://schema.org", "@type": "Blog", "@id": `${absoluteUrl("/blogs")}#blog`, name: "Saraswati Tutorials Educational Blogs", url: absoluteUrl("/blogs"), inLanguage: "en-IN", publisher: { "@id": `${absoluteUrl("/")}#organization` } },
];

const SCATTER = [
  { name: "specs", style: { width: 118, left: "43%", bottom: 22, transform: "rotate(-9deg)", opacity: 0.6 } },
  { name: "leaf", style: { width: 66, right: "2%", top: 120, transform: "rotate(16deg)", opacity: 0.55 } },
];

const TOPIC_TEXT = {
  tutors: "What to ask and what to check",
  exams: "CBSE, Class 10 and Class 12",
  habits: "Focus, confidence and weak subjects",
  parents: "Deciding on home or online tuition",
};

function LatestSpread({ blogs }) {
  const [first, ...others] = blogs;
  return (
    <section aria-label="Latest articles" className="desk-sheet desk-spread">
      <article className="flex flex-col">
        <p className="desk-hand text-[22px] leading-tight" style={{ color: "var(--red)" }}>Newest</p>
        <h2 className="mt-3 text-[26px] font-extrabold leading-[1.18] tracking-tight sm:text-[33px]">
          <Link to={blogPath(first)} className="decoration-[3px] underline-offset-[6px] hover:underline" style={{ textDecorationColor: "var(--red)" }}>{first.title}</Link>
        </h2>
        <p className="mt-4 text-[16.5px] leading-relaxed" style={{ color: "var(--ink-2)" }}>{excerptOf(first)}</p>
        <p className="mt-4 text-[14.5px] font-semibold" style={{ color: "var(--ink-2)" }}>{formatBlogDate(first.createdAt)}, {minutesOf(first)} min read</p>
        <Link to={blogPath(first)} className="desk-button mt-7 self-start">Read the article</Link>
      </article>
      <div>
        <p className="desk-hand text-[22px] leading-tight" style={{ color: "var(--red)" }}>Also new</p>
        <ul className="mt-2">
          {others.map((blog) => (
            <li key={blog._id} className="border-b py-5 last:border-0 last:pb-0" style={{ borderColor: "var(--rule)" }}>
              <h3 className="text-[18.5px] font-bold leading-snug">
                <Link to={blogPath(blog)} className="decoration-2 underline-offset-4 hover:underline" style={{ textDecorationColor: "var(--red)" }}>{blog.title}</Link>
              </h3>
              <p className="mt-1.5 text-[14.5px] font-semibold" style={{ color: "var(--ink-2)" }}>{topicOf(blog).label}, {minutesOf(blog)} min read</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Topics({ counts, topic, onPick }) {
  return (
    <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-9 lg:grid-cols-4 lg:gap-x-7">
      {BLOG_TOPICS.map((item, index) => {
        const photo = PHOTOS[`topic-${item.id}`];
        return (
          <button key={item.id} type="button" className="desk-topic" aria-pressed={topic === item.id} onClick={() => onPick(topic === item.id ? "" : item.id)}>
            <span className="desk-photo block !pb-[10px]" style={{ transform: `rotate(${[-1.4, 1.1, -0.8, 1.5][index]}deg)` }}>
              <img src={photo.src} width={photo.width} height={photo.height} alt={photo.alt} loading="lazy" decoding="async" />
            </span>
            <span className="mt-5 block text-[18px] font-extrabold tracking-tight sm:text-[20px]"><strong>{item.label}</strong></span>
            <span className="mt-2 block text-[14.5px] leading-snug" style={{ color: "var(--ink-2)" }}>{TOPIC_TEXT[item.id]}</span>
            <span className="mt-1 block text-[14px] font-bold" style={{ color: "var(--pen)" }}>{counts[item.id] || 0} articles</span>
          </button>
        );
      })}
    </div>
  );
}

// Rows past the limit are in the page but hidden, so search engines find every article
function IndexPage({ blogs, total, limit, onMore }) {
  const shown = Math.min(blogs.length, limit);
  return (
    <>
      <div className="desk-sheet mt-6 rounded-sm">
        <p className="desk-hand border-b px-5 py-3 text-center text-[27px] font-bold leading-snug" style={{ borderColor: "var(--rule)" }}>Index</p>
        {shown === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-[19px] font-bold">No article matches that</p>
            <p className="mt-2" style={{ color: "var(--ink-2)" }}>Try a shorter word, or choose All topics.</p>
          </div>
        ) : (
          <table className="desk-index">
            <thead>
              <tr>
                <th scope="col" className="w-[72px] whitespace-nowrap">S. No.</th>
                <th scope="col">Title</th>
                <th scope="col" className="w-[170px]">Topic</th>
                <th scope="col" className="w-[128px]">Date</th>
                <th scope="col" className="w-[92px]">Read</th>
              </tr>
            </thead>
            <tbody>
              {blogs.map((blog, index) => (
                <tr key={blog._id} hidden={index >= limit}>
                  <td className="is-no desk-hand !text-[20px]" style={{ color: "var(--pen)" }}>{index + 1}</td>
                  <td className="is-title">
                    <Link to={blogPath(blog)}>{blog.title}</Link>
                    <span className="is-meta">{topicOf(blog).label}, {formatBlogDate(blog.createdAt)}, {minutesOf(blog)} min</span>
                  </td>
                  <td className="is-wide">{topicOf(blog).label}</td>
                  <td className="is-wide whitespace-nowrap tabular-nums">{formatBlogDate(blog.createdAt)}</td>
                  <td className="is-wide whitespace-nowrap tabular-nums">{minutesOf(blog)} min</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-[15px] font-semibold" style={{ color: "var(--ink-2)" }} aria-live="polite">Showing {shown} of {blogs.length}{blogs.length < total ? ` (${total} in all)` : ""}</p>
        {shown < blogs.length && <button type="button" className="desk-button is-quiet" onClick={onMore}>Turn the page</button>}
      </div>
    </>
  );
}

function Waiting() {
  return (
    <div className="desk-sheet desk-spread" role="status">
      {[0, 1].map((side) => (
        <div key={side}>
          {[70, 100, 92, 60].map((width, index) => <div key={index} className="mb-5 h-5 animate-pulse rounded" style={{ width: `${width}%`, background: "var(--rule)" }} />)}
        </div>
      ))}
      <span className="sr-only">Loading articles</span>
    </div>
  );
}

export default function BlogPage() {
  const [blogs, setBlogs] = useState(() => pageData("/blogs")?.blogs || []);
  const [status, setStatus] = useState(blogs.length ? "ready" : "loading");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [params, setParams] = useSearchParams();
  const topic = BLOG_TOPICS.some((item) => item.id === params.get("topic")) ? params.get("topic") : "";

  const load = useCallback(() => {
    // Articles already on screen stay there while the newest list loads
    setStatus((now) => (now === "ready" ? now : "loading"));
    fetch(`${API_BASE}/blogs`)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((data) => {
        setBlogs(Array.isArray(data) ? data : []);
        setStatus("ready");
      })
      .catch((error) => {
        console.error("Blog fetch error:", error);
        setStatus((now) => (now === "ready" ? now : "failed"));
      });
  }, []);
  useEffect(load, [load]);

  const pickTopic = (id, jump = false) => {
    setParams(id ? { topic: id } : {}, { replace: true, preventScrollReset: true });
    setLimit(PAGE_SIZE);
    if (jump) document.getElementById("index")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  const counts = useMemo(() => blogs.reduce((all, blog) => ({ ...all, [topicOf(blog).id]: (all[topicOf(blog).id] || 0) + 1 }), {}), [blogs]);
  const searchable = useMemo(() => blogs.map((blog) => ({ blog, text: `${blog.title} ${blog.author || ""} ${blog.content ? stripHtml(blog.content) : blog.excerpt}`.toLowerCase() })), [blogs]);
  const found = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return searchable.filter(({ blog, text }) => (!topic || topicOf(blog).id === topic) && words.every((word) => text.includes(word))).map(({ blog }) => blog);
  }, [searchable, query, topic]);

  return (
    <DeskPage>
      <Seo
        title="Educational Blogs for Parents & Students | Saraswati Tutorials"
        description="Articles on choosing a home tutor, study habits, board exams and learning at home, written for parents and students by the Saraswati Tutorials team."
        path="/blogs"
        schema={SCHEMA}
      />
      <DeskHero
        page="Blogs"
        title={<>Educational blogs for <span className="desk-mark">parents and students</span></>}
        scatter={SCATTER}
        actions={
          <>
            <a href="#index" className="desk-button">Open the index</a>
            <Link to="/study-tips" className="desk-button is-quiet">Study tips</Link>
          </>
        }
        photos={
          <>
            <Photo name="library" caption="A quiet hour with a book" captionSide="left" tilt={-1.6} taped priority className="lg:ml-2 lg:max-w-[430px]" />
            <Photo name="reading-together" caption="Reading together" tilt={4} className="!absolute -bottom-8 right-0 hidden w-[230px] lg:block" sizes="230px" />
            <Doodle name="books" className="absolute -bottom-7 right-2 w-28 lg:hidden" />
          </>
        }
      >
        <p>How to choose a tutor, how to build a study habit, how to get through a board year. Short reads, {blogs.length ? `${blogs.length} of them so far` : "in plain language"}.</p>
      </DeskHero>
      <DeskTabs current="/blogs" />

      <div className="desk-wrap py-14 lg:py-20">
        {status === "loading" && <Waiting />}
        {status === "failed" && (
          <div className="desk-sheet rounded-md px-6 py-14 text-center" role="alert">
            <h2 className="text-[23px] font-extrabold">The articles did not load</h2>
            <p className="mt-2" style={{ color: "var(--ink-2)" }}>Check your internet connection and try once more.</p>
            <button type="button" className="desk-button mt-6" onClick={load}>Try again</button>
          </div>
        )}
        {status === "ready" && blogs.length === 0 && <p className="text-[19px] font-bold">New articles are being written. Please come back soon.</p>}
        {status === "ready" && blogs.length > 0 && <LatestSpread blogs={blogs.slice(0, 4)} />}
      </div>

      {blogs.length > 0 && (
        <>
          <section className="desk-section is-desk">
            <div className="desk-wrap">
              <h2>Choose a topic</h2>
              <Topics counts={counts} topic={topic} onPick={(id) => pickTopic(id, Boolean(id))} />
            </div>
          </section>
          <section id="index" className="desk-section scroll-mt-16">
            <div className="desk-wrap">
              <div className="grid items-end gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
                <h2>All articles</h2>
                <div className="desk-field">
                  <label htmlFor="blog-search">Search the articles</label>
                  <input id="blog-search" type="search" value={query} onChange={(event) => { setQuery(event.target.value); setLimit(PAGE_SIZE); }} placeholder="Physics, exam stress, Class 10" />
                </div>
              </div>
              <div className="desk-choice mt-7" role="group" aria-label="Topic">
                <button type="button" aria-pressed={!topic} onClick={() => pickTopic("")}>All topics</button>
                {BLOG_TOPICS.map((item) => <button key={item.id} type="button" aria-pressed={topic === item.id} onClick={() => pickTopic(item.id)}>{item.label}</button>)}
              </div>
              <IndexPage blogs={found} total={blogs.length} limit={limit} onMore={() => setLimit((value) => value + PAGE_SIZE)} />
            </div>
          </section>
        </>
      )}
      <DeskCover title="Looking for a tutor?" text="Tell us the class, board and subjects. We suggest tutors near you or online, and arrange a demo class first." />
    </DeskPage>
  );
}
