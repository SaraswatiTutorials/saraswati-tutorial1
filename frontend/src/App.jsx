import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";

import HomePage from "./pages/HomePage";
import MumbaiPage from "./pages/MumbaiPage";
import ParentOnboarding from "./pages/ParentOnboarding";
import AnalyticsTracker from "./components/AnalyticsTracker";
import { NoIndex, SiteDefaults } from "./components/seo/Seo";
import { ABOUT_PATHS, AREAS_PATH, BOARDS_HUB_PATH, BOARD_PATHS, CONTACT_PATHS, ONLINE_TUITION_PATH, PARENT_PATHS, RESOURCE_PATHS, SEO_PATHS, SUBJECT_PATHS, TUTOR_PATHS } from "./seo/routes";
import { APP_SHELL_CLASS } from "./appShell";


// Every other page is downloaded only when it is opened, so visitors do not
// download the admin dashboard and admins do not download the public pages.
// If a page file is missing (the site was updated while this tab was open), reload once.
// page.preload() downloads it in advance; React then renders it without a loading state.
function lazyPage(importPage) {
  let loaded = null;
  const load = () =>
    importPage().then((module) => {
      loaded = module;
      return module;
    });
  const Page = lazy(() =>
    // Already downloaded: hand React the module straight away (no "Loading..." flash)
    loaded
      ? { then: (resolve) => resolve(loaded) }
      : load()
          .then((module) => {
            sessionStorage.removeItem("pageReloadedForUpdate");
            return module;
          })
          .catch((error) => {
            if (!sessionStorage.getItem("pageReloadedForUpdate")) {
              sessionStorage.setItem("pageReloadedForUpdate", "1");
              window.location.reload();
              return new Promise(() => {});
            }
            throw error;
          })
  );
  Page.preload = load;
  return Page;
}

const AdminDashboard = lazyPage(() => import("./pages/AdminDashboard"));
const AdminLogin = lazyPage(() => import("./pages/AdminLogin"));
const ParentEnquiryForm = lazyPage(() => import("./pages/ParentEnquiryForm"));
const BlogPage = lazyPage(() => import("./pages/BlogPage"));
const BlogDetail = lazyPage(() => import("./pages/BlogDetail"));
const ThankYou = lazyPage(() => import("./pages/ThankYou"));
const TutorFeedback = lazyPage(() => import("./pages/TutorFeedback"));
const ReviewPage = lazyPage(() => import("./pages/ReviewPage"));
const DemoTimePicker = lazyPage(() => import("./pages/DemoTimePicker"));
const TutorRegistration = lazyPage(() => import("./pages/TutorRegistration"));
const PartialTutorForm = lazyPage(() => import("./pages/PartialTutorForm"));
const JoinCommunity = lazyPage(() => import("./pages/JoinCommunity"));
const PaymentPage = lazyPage(() => import("./pages/PaymentPage"));
const BlogLogin = lazyPage(() => import("./pages/BlogLogin"));
const AdminBlogEditor = lazyPage(() => import("./pages/AdminBlogEditor"));
const CategoryPage = lazyPage(() => import("./pages/CategoryPage"));
const CoursePage = lazyPage(() => import("./pages/CoursePage"));
const SubCategoryPage = lazyPage(() => import("./pages/SubCategoryPage"));
const PrivacyPolicy = lazyPage(() => import("./pages/PrivacyPolicy"));
const Disclaimer = lazyPage(() => import("./pages/Disclaimer"));
const TermsConditions = lazyPage(() => import("./pages/TermsAndConditions"));
const Testimonials = lazyPage(() => import("./pages/Testimonials"));
const TeacherLogin = lazyPage(() => import("./pages/TeacherLogin"));
const TeacherDashboard = lazyPage(() => import("./pages/TeacherDashboard"));
const ParentPortal = lazyPage(() => import("./pages/ParentPortal"));
const ParentDashboardPreview = lazyPage(() => import("./pages/ParentDashboardPreview"));
// Subject, class, area and hub pages (content in seo/content.js)
const SeoPage = lazyPage(() => import("./pages/SeoPage"));
const SubjectPage = lazyPage(() => import("./pages/SubjectPage"));
// Boards menu (content in seo/boards.js). Each board has its own page design.
const BOARD_COMPONENTS = {
  "/cbse-tuition-bangalore": lazyPage(() => import("./pages/boards/CbsePage")),
  "/icse-tuition-bangalore": lazyPage(() => import("./pages/boards/IcsePage")),
  "/igcse-tuition-bangalore": lazyPage(() => import("./pages/boards/IgcsePage")),
  "/ib-tuition-bangalore": lazyPage(() => import("./pages/boards/IbPage")),
  "/karnataka-state-board-tuition-bangalore": lazyPage(() => import("./pages/boards/KarnatakaPage")),
  "/nios-tuition-bangalore": lazyPage(() => import("./pages/boards/NiosPage")),
};
const BoardsCompare = lazyPage(() => import("./pages/BoardsCompare"));
// Resources menu (content in seo/resources.js)
const StudyTips = lazyPage(() => import("./pages/StudyTips"));
const ExamPreparation = lazyPage(() => import("./pages/ExamPreparation"));
const RESOURCE_COMPONENTS = { "/study-tips": StudyTips, "/exam-preparation": ExamPreparation };
// About Us menu (content in seo/about.js). Each page has its own design.
const ABOUT_COMPONENTS = {
  "/about-us": lazyPage(() => import("./pages/about/AboutUsPage")),
  "/our-approach": lazyPage(() => import("./pages/about/OurApproachPage")),
  "/why-choose-us": lazyPage(() => import("./pages/about/WhyChooseUsPage")),
};
// Tutors menu (content in seo/tutors.js). Each page has its own design.
const TUTOR_COMPONENTS = {
  "/become-a-tutor": lazyPage(() => import("./pages/tutors/BecomeTutorPage")),
  "/tutor-benefits": lazyPage(() => import("./pages/tutors/TutorBenefitsPage")),
  "/tutor-faqs": lazyPage(() => import("./pages/tutors/TutorFaqsPage")),
};
// Parents menu (content in seo/parents.js). Each page has its own design; Online Tuition keeps
// its text in seo/content.js but has a design of its own too.
const PARENT_COMPONENTS = {
  "/find-a-tutor": lazyPage(() => import("./pages/parents/FindTutorPage")),
  "/home-tuition-bangalore": lazyPage(() => import("./pages/parents/HomeTuitionPage")),
  "/how-it-works": lazyPage(() => import("./pages/parents/HowItWorksPage")),
  "/plans-and-fees": lazyPage(() => import("./pages/parents/PlansFeesPage")),
  "/parent-faqs": lazyPage(() => import("./pages/parents/ParentFaqsPage")),
  [ONLINE_TUITION_PATH]: lazyPage(() => import("./pages/parents/OnlineTuitionPage")),
};

const AreasPage = lazyPage(() => import("./pages/AreasPage"));

// Contact menu (content in seo/contact.js). Each page has its own design.
const CONTACT_COMPONENTS = {
  "/contact-details": lazyPage(() => import("./pages/contact/ContactDetailsPage")),
  "/general-enquiry": lazyPage(() => import("./pages/contact/GeneralEnquiryPage")),
};

// Pages that arrive prerendered (scripts/prerender.mjs): main.jsx downloads their code
// before React starts, so the prerendered HTML is swapped for an identical page.
export function preloadRoute(pathname) {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (RESOURCE_PATHS.includes(path)) return RESOURCE_COMPONENTS[path].preload();
  if (ABOUT_PATHS.includes(path)) return ABOUT_COMPONENTS[path].preload();
  if (TUTOR_PATHS.includes(path)) return TUTOR_COMPONENTS[path].preload();
  if (PARENT_COMPONENTS[path]) return PARENT_COMPONENTS[path].preload();
  if (CONTACT_PATHS.includes(path)) return CONTACT_COMPONENTS[path].preload();
  if (path === AREAS_PATH) return AreasPage.preload();
  if (SUBJECT_PATHS.includes(path)) return SubjectPage.preload();
  if (path === BOARDS_HUB_PATH) return BoardsCompare.preload();
  if (BOARD_PATHS.includes(path)) return BOARD_COMPONENTS[path].preload();
  if (path === "/blogs") return BlogPage.preload();
  if (path.startsWith("/blogs/")) return BlogDetail.preload();
  return SEO_PATHS.includes(path) ? SeoPage.preload() : Promise.resolve();
}

// Admin Protected Route
function ProtectedRoute({ children }) {
  const token = localStorage.getItem("adminToken");
  return token ? children : <Navigate to="/admin-login" replace />;
}

// Blog Editor Protected Route
function BlogProtectedRoute({ children }) {
  const token = localStorage.getItem("blogEditorToken");
  return token ? children : <Navigate to="/blog-login" replace />;
}

// Tutor Protected Route
function TutorProtectedRoute({ children }) {
  const token = localStorage.getItem("tutorToken");
  return token ? children : <Navigate to="/teacher/login" replace />;
}

// Logins, dashboards, payment and one-time links: kept out of search results
function Private({ children }) {
  return (
    <>
      <NoIndex />
      {children}
    </>
  );
}

function NotFound() {
  return (
    <>
      <NoIndex title="Page not found | Saraswati Tutorials" />
      <h1>404 - Page Not Found</h1>
    </>
  );
}

export default function App() {
  const host = typeof window !== "undefined" ? window.location.hostname : "";

  const isMumbaiSubdomain =
    host === "mumbai.saraswatitutorial.com" ||
    host.startsWith("mumbai.");

  // tnc.saraswatitutorials.com (handles both spellings of domain)
  const isTncSubdomain =
    host === "tnc.saraswatitutorials.com" ||
    host === "tnc.saraswatitutorial.com" ||
    host.startsWith("tnc.");

  return (
    <HelmetProvider>
      <div className={APP_SHELL_CLASS}>
        <SiteDefaults />
        <AnalyticsTracker />
        <Suspense fallback={<div className="py-24 text-center text-sm font-semibold text-slate-500">Loading...</div>}>
        <Routes>
          {/* Public Pages */}
          <Route
            path="/"
            element={
              isTncSubdomain
                ? <ParentOnboarding />
                : isMumbaiSubdomain
                ? <MumbaiPage />
                : <HomePage />
            }
          />

          <Route path="/mumbai" element={<MumbaiPage />} />

          {SEO_PATHS.filter((path) => !PARENT_COMPONENTS[path] && path !== AREAS_PATH).map((path) => (
            <Route key={path} path={path} element={SUBJECT_PATHS.includes(path) ? <SubjectPage /> : <SeoPage />} />
          ))}

          <Route path={BOARDS_HUB_PATH} element={<BoardsCompare />} />
          {BOARD_PATHS.map((path) => {
            const Board = BOARD_COMPONENTS[path];
            return <Route key={path} path={path} element={<Board />} />;
          })}

          {RESOURCE_PATHS.map((path) => {
            const ResourcePage = RESOURCE_COMPONENTS[path];
            return <Route key={path} path={path} element={<ResourcePage />} />;
          })}

          {ABOUT_PATHS.map((path) => {
            const AboutPage = ABOUT_COMPONENTS[path];
            return <Route key={path} path={path} element={<AboutPage />} />;
          })}
          {TUTOR_PATHS.map((path) => {
            const Tutor = TUTOR_COMPONENTS[path];
            return <Route key={path} path={path} element={<Tutor />} />;
          })}
          <Route path={AREAS_PATH} element={<AreasPage />} />
          {[...PARENT_PATHS, ONLINE_TUITION_PATH].map((path) => {
            const ParentPage = PARENT_COMPONENTS[path];
            return <Route key={path} path={path} element={<ParentPage />} />;
          })}

          {CONTACT_PATHS.map((path) => {
            const ContactPage = CONTACT_COMPONENTS[path];
            return <Route key={path} path={path} element={<ContactPage />} />;
          })}
          <Route path="/contact" element={<Navigate to="/contact-details" replace />} />
          <Route path="/contact-us" element={<Navigate to="/contact-details" replace />} />

          <Route path="/blogs" element={<BlogPage />} />
          <Route path="/blogs/:slug" element={<BlogDetail />} />
          <Route path="/parent-enquiry" element={<ParentEnquiryForm />} />
          <Route path="/thank-you" element={<Private><ThankYou /></Private>} />
          <Route path="/tutor-feedback/:token" element={<Private><TutorFeedback /></Private>} />
          <Route path="/review" element={<Private><ReviewPage /></Private>} />
          <Route path="/r/:from" element={<Private><ReviewPage /></Private>} />
          <Route path="/demo-time/:token" element={<Private><DemoTimePicker /></Private>} />
          <Route path="/tutor-verification" element={<TutorRegistration />} />
          <Route path="/partial-verification" element={<Private><PartialTutorForm /></Private>} />
          <Route path="/join-community" element={<Private><JoinCommunity /></Private>} />
          <Route path="/tutor-register" element={<Navigate to="/tutor-verification" replace />} />
          <Route path="/payment" element={<Private><PaymentPage /></Private>} />

          {/* Teacher & Parent Portal Routes */}
          <Route path="/teacher/login" element={<Private><TeacherLogin /></Private>} />
          <Route path="/teacher-login" element={<Navigate to="/teacher/login" replace />} />
          <Route
            path="/teacher/dashboard"
            element={
              <Private>
                <TutorProtectedRoute>
                  <TeacherDashboard />
                </TutorProtectedRoute>
              </Private>
            }
          />
          <Route path="/parent/login" element={<Private><ParentPortal /></Private>} />
          <Route path="/parent/attendance" element={<Navigate to="/parent/login" replace />} />
          <Route path="/parent-dashboard" element={<ParentDashboardPreview />} />

          {/* Admin Login */}
          <Route path="/admin-login" element={<Private><AdminLogin /></Private>} />

          {/* Blog Editor Login */}
          <Route path="/blog-login" element={<Private><BlogLogin /></Private>} />

          {/* Admin Dashboard */}
          <Route
            path="/admin"
            element={
              <Private>
                <ProtectedRoute>
                  <AdminDashboard />
                </ProtectedRoute>
              </Private>
            }
          />

          {/* Blog Editor Page */}
          <Route
            path="/admin/blogs"
            element={
              <Private>
                <BlogProtectedRoute>
                  <AdminBlogEditor />
                </BlogProtectedRoute>
              </Private>
            }
          />

          <Route path="/testimonials" element={<Testimonials />} />

          <Route path="/courses/:category" element={<CategoryPage />} />
          <Route path="/courses/:main/:sub" element={<SubCategoryPage />} />
          <Route path="/courses/:main/:sub/:course" element={<CoursePage />} />

          <Route path="/terms-conditions" element={<TermsConditions />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/disclaimer" element={<Disclaimer />} />

          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
      </div>
    </HelmetProvider>
  );
}
