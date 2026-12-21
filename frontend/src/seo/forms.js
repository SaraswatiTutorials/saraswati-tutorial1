// The pages that are forms. They load in the browser only: a prerendered form would be replaced
// when the app starts, and could wipe what a parent had already typed. So the build
// (scripts/prerender.mjs) writes just their head tags, and this short summary for crawlers and
// visitors without JavaScript. Each page's <Seo> uses the same title and description.
// updated: when the page last changed, for sitemap.xml. Change it when you change the page.
export const FORM_PAGES = {
  "/parent-enquiry": {
    path: "/parent-enquiry",
    name: "Parent Enquiry",
    title: "Request a Home Tutor in Bangalore | Parent Enquiry",
    description: "Tell us your child's class, board, subjects and locality, and Saraswati Tutorials will shortlist home or online tutors and arrange a demo class.",
    h1: "Request a home or online tutor",
    summary: "Tell us your child's class, board, subjects, locality and the timings that suit you. We send up to three tutor profiles, and the first demo class is free.",
    links: [
      { path: "/how-it-works", label: "How it works" },
      { path: "/plans-and-fees", label: "Plans and fees" },
      { path: "/parent-faqs", label: "Questions parents ask" },
    ],
    updated: "2026-12-17",
  },
  "/tutor-verification": {
    path: "/tutor-verification",
    name: "Tutor Registration",
    title: "Become a Home Tutor in Bangalore | Saraswati Tutorials",
    description: "Apply to teach with Saraswati Tutorials: home and online tuition for Classes 1 to 12 and degree courses in Bangalore and Mumbai. Share your subjects, boards and areas.",
    h1: "Apply to teach with Saraswati Tutorials",
    summary: "Share your subjects, boards, the classes you teach and the areas you can reach, for home and online tuition in Bangalore and Mumbai.",
    links: [
      { path: "/become-a-tutor", label: "Become a tutor" },
      { path: "/tutor-benefits", label: "Tutor benefits" },
      { path: "/tutor-faqs", label: "Questions tutors ask" },
    ],
    updated: "2026-12-14",
  },
  "/terms-conditions": {
    path: "/terms-conditions",
    name: "Parent Service and Onboarding Fee",
    title: "Parent Service and Onboarding Fee | Saraswati Tutorials",
    description: "Saraswati Tutorials parent service and onboarding fee — what you get, what you pay and when, and the terms to accept.",
    h1: "Parent service and onboarding fee",
    summary: "What you get, what you pay and when, and the terms to accept before regular classes start.",
    links: [
      { path: "/plans-and-fees", label: "Plans and fees" },
      { path: "/parent-faqs", label: "Questions parents ask" },
    ],
    updated: "2026-12-14",
  },
};

export const FORM_PATHS = Object.keys(FORM_PAGES);
