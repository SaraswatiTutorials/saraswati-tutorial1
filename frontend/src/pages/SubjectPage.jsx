import { useLocation } from "react-router-dom";
import StemPage from "../components/subjects/StemPage";
import { SEO_PAGES } from "../seo/content";
import { pageSchema, updatedOn } from "../seo/pageSchema";

// The subjects in SUBJECT_PATHS (seo/routes.js): a 3D scene and labs to play with. They have their own
// file, so the class and area pages (SeoPage.jsx) do not download the labs.
export default function SubjectPage() {
  const { pathname } = useLocation();
  const page = SEO_PAGES[pathname.replace(/\/+$/, "")];
  return page ? <StemPage key={page.path} page={page} schema={pageSchema(page)} updated={updatedOn(page)} /> : null;
}
