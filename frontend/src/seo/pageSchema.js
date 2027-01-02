// The search data (JSON-LD) and the "last updated" date of the pages in seo/content.js
import { plainText } from "../components/seo/RichText";
import { CONTENT_UPDATED } from "./content";
import { feeFrom } from "./fees";
import { breadcrumbSchema, faqSchema, organizationSchema, serviceSchema, webPageSchema } from "./site";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const formatDate = (iso) => {
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
};

// image: the full URL of the page's main photo
export function pageSchema(page, image) {
  const schema = [
    organizationSchema(),
    breadcrumbSchema(page.crumbs),
    webPageSchema({ path: page.path, name: page.title, description: page.description, dateModified: page.updated || CONTENT_UPDATED, image }),
  ];
  if (page.service) {
    schema.push(
      serviceSchema({
        name: page.h1,
        description: page.description,
        path: page.path,
        serviceType: page.service.serviceType,
        area: page.service.area,
        audience: page.service.audience,
        feeFrom: feeFrom(page.service.feeClass, "CBSE", page.service.online),
      })
    );
  }
  if (page.faqs.length) schema.push(faqSchema(page.faqs.map((faq) => ({ q: faq.q, a: plainText(faq.a) }))));
  return schema;
}

export const updatedOn = (page) => formatDate(page.updated || CONTENT_UPDATED);
