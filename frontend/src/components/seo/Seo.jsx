import { Helmet } from "react-helmet-async";
import { OG_IMAGE_URL, SITE_NAME, absoluteUrl } from "../../seo/site";

// Defaults for every page; a page's own <Seo> overrides any of them.
export function SiteDefaults() {
  return (
    <Helmet>
      <title>Home Tuition in Bangalore | Saraswati Tutorials</title>
      <meta
        name="description"
        content="Saraswati Tutorials arranges verified home and online tutors in Bangalore for Classes 1 to 12 and degree courses: CBSE, ICSE, IGCSE, IB and State Board."
      />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="en_IN" />
      <meta property="og:type" content="website" />
      <meta property="og:image" content={OG_IMAGE_URL} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content="A home tutor teaching a student at a study table" />
      <meta name="twitter:card" content="summary_large_image" />
    </Helmet>
  );
}

// path: the page's own path (canonical URL); schema: JSON-LD objects
export default function Seo({ title, description, path, noindex = false, type = "website", image, schema = [] }) {
  const url = path ? absoluteUrl(path) : null;
  return (
    <Helmet>
      <title>{title}</title>
      {description && <meta name="description" content={description} />}
      <meta name="robots" content={noindex ? "noindex, follow" : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"} />
      {url && <link rel="canonical" href={url} />}
      <meta property="og:title" content={title} />
      {description && <meta property="og:description" content={description} />}
      {url && <meta property="og:url" content={url} />}
      <meta property="og:type" content={type} />
      {image && <meta property="og:image" content={image} />}
      <meta name="twitter:title" content={title} />
      {description && <meta name="twitter:description" content={description} />}
      {schema.map((item, index) => (
        <script key={index} type="application/ld+json">{JSON.stringify(item).replace(/</g, "\\u003c")}</script>
      ))}
    </Helmet>
  );
}

// For private pages (logins, dashboards, one-time links): keep them out of search results
export function NoIndex({ title }) {
  return (
    <Helmet>
      {title && <title>{title}</title>}
      <meta name="robots" content="noindex, nofollow" />
    </Helmet>
  );
}
