// The pages in the Resources menu (site header, mobile menu, footer and page tabs)
import blogs from "../../assets/resources/menu-blogs.webp";
import tips from "../../assets/resources/menu-tips.webp";
import exam from "../../assets/resources/menu-exam.webp";

export const RESOURCE_LINKS = [
  { to: "/blogs", title: "Educational Blogs", text: "Articles for parents and students", photo: blogs },
  { to: "/study-tips", title: "Study Tips", text: "Timetables, revision dates and subject-wise tips", photo: tips },
  { to: "/exam-preparation", title: "Exam Preparation", text: "2027 board dates, a study plan and checklist", photo: exam },
];
