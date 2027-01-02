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
      <meta name="twitter:card" content="summary_large_image" />
    </Helmet>
  );
}

const DEFAULT_IMAGE = { url: OG_IMAGE_URL, width: 1200, height: 630, alt: "A home tutor teaching a student at a study table" };

// path: the page's own path (canonical URL); schema: JSON-LD objects.
// image: the page's main picture (full URL), which Google may show beside the result; imageAlt says what is in it
export default function Seo({ title, description, path, noindex = false, type = "website", image, imageAlt, schema = [] }) {
  const picture = image ? { url: image, alt: imageAlt } : DEFAULT_IMAGE;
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
      <meta property="og:image" content={picture.url} />
      {picture.width && <meta property="og:image:width" content={String(picture.width)} />}
      {picture.height && <meta property="og:image:height" content={String(picture.height)} />}
      {picture.alt && <meta property="og:image:alt" content={picture.alt} />}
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
