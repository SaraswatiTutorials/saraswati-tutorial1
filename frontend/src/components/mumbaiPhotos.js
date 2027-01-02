// Photos on the cards of the Mumbai page: the site's own photos, from the Subject, Boards,
// Resources and About pages (where each one came from is noted in those files).
import { ABOUT_PHOTOS } from "./about/photos";
import { BOARD_PHOTOS } from "./boards/photos";
import { PHOTOS } from "./resources/photos";
import { SUBJECT_PHOTOS } from "./subjects/photos";

const subject = (name) => SUBJECT_PHOTOS[`/${name}-tuition-bangalore`];
const BY_SA = { licence: "CC BY-SA 4.0", terms: "https://creativecommons.org/licenses/by-sa/4.0/" };

// Keyed by the title of the card
export const MUMBAI_PHOTOS = {
  "Mathematics Home Tuition": subject("maths-home"),
  "Science Home Tuition": subject("science"),
  "Physics Home Tuition": subject("physics-home"),
  "Chemistry Home Tuition": subject("chemistry-home"),
  "Biology Home Tuition": subject("biology-home"),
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
