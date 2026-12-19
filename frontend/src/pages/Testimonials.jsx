import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import Seo from "../components/seo/Seo";
import SlamBook from "../components/reviews/SlamBook";
import { REVIEWS } from "../data/reviews";

// The slam book of the home page, on a page of its own
export default function Testimonials() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <SiteHeader city="Bangalore" />
      <main>
        <Seo
          title="Parent Testimonials | Saraswati Tutorials Bangalore"
          description="What parents and students say about home tuition with Saraswati Tutorials in Bangalore."
          path="/testimonials"
        />
        <SlamBook reviews={REVIEWS} heading="h1" className="is-page" />
      </main>
      <SiteFooter city="Bangalore" />
    </div>
  );
}
