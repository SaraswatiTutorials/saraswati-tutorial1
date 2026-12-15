// Structured data for the Study Tips and Exam Preparation pages
import { SITE_URL, absoluteUrl, breadcrumbSchema, faqSchema, organizationSchema } from "../../seo/site";
import { RESOURCES_UPDATED } from "../../seo/resources";

export function resourceSchema(page, faqs, image) {
  const organization = { "@id": `${absoluteUrl("/")}#organization` };
  return [
    organizationSchema(),
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: page.h1,
      description: page.description,
      url: absoluteUrl(page.path),
      mainEntityOfPage: absoluteUrl(page.path),
      image: `${SITE_URL}${image}`,
      author: organization,
      publisher: organization,
      dateModified: RESOURCES_UPDATED,
      inLanguage: "en-IN",
    },
    breadcrumbSchema([
      { name: "Home", path: "/" },
      { name: page.h1, path: page.path },
    ]),
    faqSchema(faqs.map((faq) => ({ q: faq.q, a: faq.a.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") }))),
  ];
}
