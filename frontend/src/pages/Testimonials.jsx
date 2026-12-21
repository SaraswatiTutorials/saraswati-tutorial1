import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import Seo from "../components/seo/Seo";
import { breadcrumbSchema, organizationSchema, webPageSchema } from "../seo/site";
import SlamBook from "../components/reviews/SlamBook";
import { REVIEWS } from "../data/reviews";

const PAGE = {
  path: "/testimonials",
  title: "Parent Testimonials | Saraswati Tutorials Bangalore",
  description: "What parents and students in Bangalore say about their home tutors from Saraswati Tutorials, in their own words, with the class, board and subject.",
};

// The slam book of the home page, on a page of its own. No review or rating markup: search
// engines do not show stars for reviews a business publishes about itself.
export default function Testimonials() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <SiteHeader city="Bangalore" />
      <main>
        <Seo
          title={PAGE.title}
          description={PAGE.description}
          path={PAGE.path}
          schema={[organizationSchema(), breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Testimonials", path: PAGE.path }]), webPageSchema({ path: PAGE.path, name: PAGE.title, description: PAGE.description })]}
        />
        <SlamBook reviews={REVIEWS} heading="h1" className="is-page" />
      </main>
      <SiteFooter city="Bangalore" />
    </div>
  );
}
