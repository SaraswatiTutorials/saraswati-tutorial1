// Business identity and structured data (JSON-LD) shared by every public page, the
// build-time prerender (scripts/prerender.mjs), sitemap.xml and llms.txt.
// Keep these facts true: search engines and AI assistants quote them.

export const SITE_URL = "https://saraswatitutorial.com";
export const SITE_NAME = "Saraswati Tutorials";
export const LOGO_URL = `${SITE_URL}/logo.png`;
export const OG_IMAGE_URL = `${SITE_URL}/og-image.jpg`;

export const CONTACT = {
  phones: [
    { label: "+91 89044 57689", tel: "+918904457689" },
    { label: "+91 90411 57689", tel: "+919041157689" },
  ],
  email: "support@saraswatitutorial.com",
  whatsapp: "https://wa.me/918904457689",
};

// Each city's support line, in the navbar and the footer
export const SUPPORT_CONTACT = {
  Bangalore: { phones: CONTACT.phones, email: CONTACT.email, whatsapp: CONTACT.whatsapp },
  Mumbai: { phones: [CONTACT.phones[1]], email: "services@saraswatitutorial.com", whatsapp: "https://wa.me/919041157689" },
};

// Facts that come from the product itself (enquiry form, fee engine, plans).
export const OFFER = {
  classes: "Classes 1 to 12 and degree courses",
  boards: ["CBSE", "ICSE / ISC", "IGCSE", "IB", "Karnataka State Board (SSLC / PUC)", "NIOS"],
  modes: ["One-to-one home tuition (in person)", "One-to-one online tuition"],
  schedules: "3 or 5 days a week, 1, 1.5 or 2 hours a class",
  cities: ["Bangalore", "Mumbai"],
};

export const absoluteUrl = (path = "/") => (path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path}`);

const ORG_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;

// catalog: [{ name, path }], the tuition services, listed on the home page only
export function organizationSchema({ catalog } = {}) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    "@id": ORG_ID,
    name: SITE_NAME,
    alternateName: "Saraswati Tutorial",
    url: `${SITE_URL}/`,
    logo: LOGO_URL,
    image: OG_IMAGE_URL,
    slogan: "Beyond Tuition",
    description:
      "Verified home tutors in Bangalore for Classes 1–12 and degree courses. Free demo within 24 hours, fees starting from ₹4,500/month. One-to-one tuition at home or online, also in Mumbai, across CBSE, ICSE, IGCSE, IB and State Board.",
    email: CONTACT.email,
    telephone: CONTACT.phones[0].tel,
    areaServed: [
      { "@type": "City", name: "Bangalore", alternateName: "Bengaluru" },
      { "@type": "City", name: "Mumbai" },
    ],
    contactPoint: CONTACT.phones.map((phone) => ({
      "@type": "ContactPoint",
      telephone: phone.tel,
      email: CONTACT.email,
      contactType: "customer service",
      areaServed: "IN",
      availableLanguage: ["English", "Hindi", "Kannada"],
    })),
    knowsAbout: [
      "Home tuition",
      "Online tuition",
      "CBSE",
      "ICSE",
      "IGCSE",
      "IB",
      "Karnataka State Board",
      "Mathematics",
      "Physics",
      "Chemistry",
      "Biology",
      "English",
    ],
  };
  if (catalog?.length) {
    schema.hasOfferCatalog = {
      "@type": "OfferCatalog",
      name: "Home and online tuition in Bangalore",
      itemListElement: catalog.map((item) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: item.name, url: absoluteUrl(item.path) } })),
    };
  }
  return schema;
}

export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: `${SITE_URL}/`,
    name: SITE_NAME,
    inLanguage: "en-IN",
    publisher: { "@id": ORG_ID },
  };
}

// The page itself: what it is, when it last changed, and that it belongs to this site.
// type: "WebPage", or a kind of page such as "CollectionPage"
export function webPageSchema({ path, name, description, dateModified, image, type = "WebPage" }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": type,
    "@id": `${absoluteUrl(path)}#webpage`,
    url: absoluteUrl(path),
    name,
    inLanguage: "en-IN",
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": ORG_ID },
  };
  if (description) schema.description = description;
  if (dateModified) schema.dateModified = dateModified;
  if (image) schema.primaryImageOfPage = image;
  return schema;
}

// items: [{ name, path }], the pages a hub page lists
export function itemListSchema(name, items) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.name, url: absoluteUrl(item.path) })),
  };
}

// crumbs: [{ name, path }] from the home page down to the current page
export function breadcrumbSchema(crumbs) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}

// One tuition service (a subject, class, board, mode or area page).
// area: one Bangalore area; areas: several (the Areas We Serve page)
export function serviceSchema({ name, description, path, serviceType, area, areas, audience, feeFrom }) {
  const place = (placeName) => ({ "@type": "Place", name: `${placeName}, Bangalore`, containedInPlace: { "@type": "City", name: "Bangalore" } });
  const schema = {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${absoluteUrl(path)}#service`,
    name,
    description,
    url: absoluteUrl(path),
    serviceType,
    provider: { "@id": ORG_ID },
    areaServed: areas?.length
      ? areas.map(place)
      : area
        ? place(area)
        : { "@type": "City", name: "Bangalore", alternateName: "Bengaluru" },
    availableChannel: {
      "@type": "ServiceChannel",
      serviceUrl: `${SITE_URL}/parent-enquiry`,
      servicePhone: { "@type": "ContactPoint", telephone: CONTACT.phones[0].tel, contactType: "customer service" },
    },
  };
  if (audience) schema.audience = { "@type": "EducationalAudience", educationalRole: "student", audienceType: audience };
  // Only a price that is shown on the page itself (worked out by the fee engine).
  if (feeFrom) {
    schema.offers = {
      "@type": "Offer",
      priceCurrency: "INR",
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        minPrice: feeFrom,
        priceCurrency: "INR",
        unitText: "MONTH",
      },
      url: `${SITE_URL}/#plans`,
    };
  }
  return schema;
}

// faqs: [{ q, a }]. Only for questions and answers shown in full on the same page.
export function faqSchema(faqs) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: { "@type": "Answer", text: faq.a },
    })),
  };
}
