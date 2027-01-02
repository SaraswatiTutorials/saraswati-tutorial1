import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { API_BASE } from "../config";
import Seo, { NoIndex } from "../components/seo/Seo";
import Doodle from "../components/resources/Doodle";
import { DeskCover, DeskPage, PencilTrail } from "../components/resources/Desk";
import { SITE_NAME, absoluteUrl, breadcrumbSchema, organizationSchema } from "../seo/site";
import { blogPath, coverUrl, formatBlogDate, minutesOf, readNext, stripHtml, topicOf } from "../utils/blog";
import { pageData } from "../utils/pageData";

function articleSeo(blog, slug) {
  const path = `/blogs/${slug}`;
  const text = stripHtml(blog.content || "");
  const description = text.length > 155 ? `${text.slice(0, 152).replace(/\s+\S*$/, "")}...` : text;
  const author = blog.author && blog.author !== "Admin"
    ? { "@type": "Person", name: blog.author }
    : { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") };
  const posting = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: blog.title,
    description,
    url: absoluteUrl(path),
    mainEntityOfPage: absoluteUrl(path),
    author,
    publisher: { "@id": `${absoluteUrl("/")}#organization` },
    inLanguage: "en-IN",
  };
  const image = coverUrl(blog.image, 1200);
  if (image) posting.image = image;
  if (blog.createdAt) posting.datePublished = blog.createdAt;
  if (blog.updatedAt) posting.dateModified = blog.updatedAt;
  // Search results show about 60 characters: a long headline goes without the blog's name after it
  const named = `${blog.title} | ${SITE_NAME} Blog`;
  return {
    title: named.length <= 60 ? named : blog.title,
    description,
    path,
    image: image || undefined,
    schema: [
      organizationSchema(),
      posting,
      breadcrumbSchema([
        { name: "Home", path: "/" },
        { name: "Educational Blogs", path: "/blogs" },
        { name: blog.title, path },
      ]),
    ],
  };
}

function Share({ title, path }) {
  const [copied, setCopied] = useState(false);
  const url = absoluteUrl(path);
  const links = [
    { label: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}` },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}` },
    { label: "X", href: `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}` },
  ];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (error) {
      console.error(error);
    }
  };
  return (
    <p className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px]">
      <span className="font-bold">Share</span>
      {links.map((link) => <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" className="desk-link py-1">{link.label}</a>)}
      <button type="button" onClick={copy} className="desk-link cursor-pointer py-1">{copied ? "Link copied" : "Copy link"}</button>
    </p>
  );
}

function Message({ title, children }) {
  return (
    <div className="desk-wrap py-20 text-center sm:py-28">
      <Doodle name="openbook" className="mx-auto w-40" />
      <h1 className="mt-8 text-[28px] font-extrabold tracking-tight">{title}</h1>
      {children}
    </div>
  );
}

export default function BlogDetail() {
  const { slug } = useParams();
  const built = pageData(`/blogs/${slug}`);
  const [blog, setBlog] = useState(built?.blog || null);
  const [allBlogs, setAllBlogs] = useState(built?.more || []);
  const [status, setStatus] = useState(built ? "ready" : "loading");

  useEffect(() => {
    let current = true;
    // A prerendered article stays on screen while the newest version loads
    const ready = pageData(`/blogs/${slug}`)?.blog || null;
    setStatus(ready ? "ready" : "loading");
    setBlog(ready);
    window.scrollTo(0, 0);
    fetch(`${API_BASE}/blogs/slug/${encodeURIComponent(slug)}`)
      .then((response) => {
        if (response.status >= 500) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((data) => {
        if (!current) return;
        const found = data && !data.message && data.title;
        setBlog(found ? data : null);
        setStatus(found ? "ready" : "missing");
      })
      .catch((error) => {
        console.error(error);
        if (current && !ready) setStatus("failed");
      });
    return () => { current = false; };
  }, [slug]);

  // The list is only for "Read next", so the article never waits for it
  useEffect(() => {
    fetch(`${API_BASE}/blogs`).then((response) => response.json()).then((data) => { if (Array.isArray(data)) setAllBlogs(data); }).catch(() => {});
  }, []);

  const more = useMemo(() => (blog ? readNext(blog, allBlogs) : []), [blog, allBlogs]);

  if (status === "loading") {
    return (
      <DeskPage>
        <div className="desk-wrap max-w-[780px] py-16" role="status">
          {[45, 100, 80, 100, 100, 92, 60].map((width, index) => <div key={index} className={`mb-5 animate-pulse rounded ${index === 1 || index === 2 ? "h-10" : "h-4"}`} style={{ width: `${width}%`, background: "var(--rule)" }} />)}
          <span className="sr-only">Loading article</span>
        </div>
      </DeskPage>
    );
  }

  if (status !== "ready") {
    const failed = status === "failed";
    return (
      <DeskPage>
        <NoIndex title={`${failed ? "Article did not load" : "Article not found"} | ${SITE_NAME}`} />
        <Message title={failed ? "The article did not load" : "We could not find that article"}>
          <p className="mt-3 text-[16.5px]" style={{ color: "var(--ink-2)" }}>{failed ? "Check your internet connection and open the page again." : "It may have been renamed or removed. The index has all our articles."}</p>
          <Link to="/blogs#index" className="desk-button mt-7">Go to all articles</Link>
        </Message>
      </DeskPage>
    );
  }

  const seo = articleSeo(blog, slug);
  const topic = topicOf(blog);
  const author = blog.author && blog.author !== "Admin" ? blog.author : `${SITE_NAME} team`;

  return (
    <DeskPage>
      <Seo title={seo.title} description={seo.description} path={seo.path} type="article" image={seo.image} schema={seo.schema} />
      <PencilTrail>
        <article className="desk-wrap pb-20 pt-10 sm:pt-14">
          <div className="mx-auto max-w-[700px]">
            <nav aria-label="Breadcrumb" className="text-[15px]" style={{ color: "var(--ink-2)" }}>
              <Link to="/blogs" className="desk-link">Educational Blogs</Link> <span aria-hidden="true">/</span> <Link to={`/blogs?topic=${topic.id}`} className="desk-link">{topic.label}</Link>
            </nav>
            <h1 className="mt-5 text-[32px] font-extrabold leading-[1.14] tracking-[-0.03em] sm:text-[46px]">{blog.title}</h1>
            <p className="mt-5 text-[15.5px] font-semibold" style={{ color: "var(--ink-2)" }}>
              {author}{formatBlogDate(blog.createdAt) && `, ${formatBlogDate(blog.createdAt, "long")}`}, <span className="whitespace-nowrap">{minutesOf(blog)} min read</span>
            </p>
          </div>
          {blog.image && (
            <div className="mx-auto mt-8 max-w-[980px] sm:mt-10">
              <figure className="desk-photo !pb-[10px]">
                <img src={coverUrl(blog.image, 1400)} alt={blog.title} className="max-h-[480px]" fetchpriority="high" />
              </figure>
            </div>
          )}
          <div className="mx-auto mt-12 max-w-[700px]">
            <div className="desk-article" dangerouslySetInnerHTML={{ __html: blog.content }} />
            <div className="mt-12 border-t pt-6" style={{ borderColor: "var(--line)" }}><Share title={blog.title} path={seo.path} /></div>
          </div>
        </article>
      </PencilTrail>

      {more.length > 0 && (
        <section className="desk-section !pt-0">
          <div className="desk-wrap">
            <h2>Read next</h2>
            <ul className="mt-8 grid gap-x-10 md:grid-cols-3">
              {more.map((item) => (
                <li key={item._id} className="border-t-2 py-6" style={{ borderColor: "var(--margin)" }}>
                  <p className="text-[14.5px] font-semibold" style={{ color: "var(--ink-2)" }}>{topicOf(item).label}, {minutesOf(item)} min read</p>
                  <h3 className="mt-2 text-[19px] font-bold leading-snug">
                    <Link to={blogPath(item)} className="decoration-2 underline-offset-4 hover:underline" style={{ textDecorationColor: "var(--red)" }}>{item.title}</Link>
                  </h3>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      <DeskCover title="Looking for a tutor?" text="Tell us the class, board and subjects. We suggest tutors near you or online, and arrange a demo class first." />
    </DeskPage>
  );
}
