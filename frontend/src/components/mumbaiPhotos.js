// Photos on the cards of the Mumbai page: the site's own photos, from the Subject, Boards,
// Resources and About pages (where each one came from is noted in those files), and four more:
//   subject-physics, subject-biology: Wikimedia Commons, with a credit
//   subject-maths, subject-chemistry: Unsplash licence, no credit needed
//     (images.unsplash.com/photo-1509228468518-180dd4864904 and photo-1532094349884-543bc11b234d)
import { ABOUT_PHOTOS } from "./about/photos";
import { BOARD_PHOTOS } from "./boards/photos";
import { PHOTOS } from "./resources/photos";
import { SUBJECT_PHOTOS } from "./subjects/photos";
import maths640 from "../assets/subjects/subject-maths-640.webp";
import maths1280 from "../assets/subjects/subject-maths-1280.webp";
import physics640 from "../assets/subjects/subject-physics-640.webp";
import physics1280 from "../assets/subjects/subject-physics-1280.webp";
import chemistry640 from "../assets/subjects/subject-chemistry-640.webp";
import chemistry1280 from "../assets/subjects/subject-chemistry-1280.webp";
import biology640 from "../assets/subjects/subject-biology-640.webp";
import biology1280 from "../assets/subjects/subject-biology-1280.webp";

const photo = (small, large, alt, credit) => ({ src: large, srcSet: `${small} 640w, ${large} 1280w`, width: 1280, height: 960, alt, credit });
const subject = (name) => SUBJECT_PHOTOS[`/${name}-tuition-bangalore`];
const BY_SA = { licence: "CC BY-SA 4.0", terms: "https://creativecommons.org/licenses/by-sa/4.0/" };

// Keyed by the title of the card
export const MUMBAI_PHOTOS = {
  "Mathematics Home Tuition": photo(maths640, maths1280, "Four equations printed on a page"),
  "Science Home Tuition": subject("science"),
  "Physics Home Tuition": photo(physics640, physics1280, "A teacher drawing physics diagrams on a whiteboard", { by: "Preply.com Images", licence: "CC BY 2.0", terms: "https://creativecommons.org/licenses/by/2.0/", page: "https://commons.wikimedia.org/wiki/File:Physics_Tutor.jpg" }),
  "Chemistry Home Tuition": photo(chemistry640, chemistry1280, "Glass flasks and beakers on a lab table"),
  "Biology Home Tuition": photo(biology640, biology1280, "Students making notes beside their microscopes in a school biology lab", { ...BY_SA, by: "Ramkrishna Advani", page: "https://commons.wikimedia.org/wiki/File:Biology_Laboratory_of_Contai_Public_School.jpg" }),
  "English Home Tuition": PHOTOS["reading-together"],
  "Hindi Home Tuition": PHOTOS["writing-notes"],
  "Social Science Home Tuition": ABOUT_PHOTOS["about-mumbai"],
  "Accounts Home Tuition": subject("accounts"),
  "Economics Home Tuition": subject("economics"),
  "Business Studies Home Tuition": subject("business-studies"),
  "Class 6 Home Tuition": PHOTOS["topic-habits"],
  "Class 7 Home Tuition": PHOTOS["desk-study"],
  "Class 8 Home Tuition": { ...PHOTOS["class-doubts"], credit: { ...BY_SA, ...PHOTOS["class-doubts"].credit } },
  "Class 9 Home Tuition": PHOTOS["topic-exams"],
  "Class 10 Home Tuition": PHOTOS["writing-exam"],
  "Class 11 Home Tuition": BOARD_PHOTOS["board-igcse"],
  "Class 12 Home Tuition": BOARD_PHOTOS["board-icse"],
  "Graduation Tuition": BOARD_PHOTOS["board-nios"],
};

// The photos whose licence asks for a credit
export const MUMBAI_CREDITS = Object.entries(MUMBAI_PHOTOS).filter(([, item]) => item.credit).map(([title, item]) => ({ title, credit: item.credit }));
