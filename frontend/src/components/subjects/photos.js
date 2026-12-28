// The photo at the top of each language, science (on English and Science, beside "How classes are taught"), social science and commerce page.
// English, Hindi and Kannada use photos already on the site (Unsplash licence, listed in
// components/resources/photos.js and components/boards/photos.js). The others are free of
// copyright, no credit needed, and came from:
//   subject-science: "Laboratory Microscope.jpg" on Wikimedia Commons, Asamoah Daniel Kwame Oware, CC0
//   subject-social: "Savandurga, Bangalore, Karnataka. Coloured aquatint", rawpixel, CC0
//   subject-accounts: "List of Account Charges, December 29, 1849" on Wikimedia Commons, public domain
//   subject-economics: "Free stock market image", rawpixel, CC0
//   subject-business: "Free hand shaking business meeting", rawpixel, CC0
// All are cut to 4:3.
import readingTogether640 from "../../assets/resources/reading-together-640.webp";
import readingTogether1280 from "../../assets/resources/reading-together-1280.webp";
import writingNotes640 from "../../assets/resources/writing-notes-640.webp";
import writingNotes1280 from "../../assets/resources/writing-notes-1280.webp";
import library640 from "../../assets/boards/board-karnataka-640.webp";
import library1280 from "../../assets/boards/board-karnataka-1280.webp";
import science640 from "../../assets/subjects/subject-science-640.webp";
import science1024 from "../../assets/subjects/subject-science-1024.webp";
import social640 from "../../assets/subjects/subject-social-640.webp";
import social829 from "../../assets/subjects/subject-social-829.webp";
import accounts640 from "../../assets/subjects/subject-accounts-640.webp";
import accounts1024 from "../../assets/subjects/subject-accounts-1024.webp";
import economics640 from "../../assets/subjects/subject-economics-640.webp";
import economics766 from "../../assets/subjects/subject-economics-766.webp";
import business640 from "../../assets/subjects/subject-business-640.webp";
import business911 from "../../assets/subjects/subject-business-911.webp";

const photo = (small, large, width, alt, caption) => ({ src: large, srcSet: `${small} 640w, ${large} ${width}w`, width, height: Math.round((width * 3) / 4), alt, caption });

// Keyed by the page's path
export const SUBJECT_PHOTOS = {
  "/english-tuition-bangalore": photo(readingTogether640, readingTogether1280, 1280, "Two young girls reading a book together on a park bench", "Reading together, out loud, is where good English starts."),
  "/science-tuition-bangalore": photo(science640, science1024, 1024, "School students taking turns to look through a microscope in a science lab", "Science makes sense when you can see it: a cell under a microscope, a reaction in a test tube."),
  "/social-science-tuition-bangalore": photo(social640, social829, 829, "An old hand-coloured print of Savandurga, a huge rock hill, rising behind a lake", "Savandurga, a huge rock hill near Bangalore, in a print made over two hundred years ago. History and geography in one picture."),
  "/hindi-tuition-bangalore": photo(writingNotes640, writingNotes1280, 1280, "A girl writing in her notebook with a pencil", "Hindi marks are won in the notebook: neat matras, the right gender, the right format."),
  "/kannada-tuition-bangalore": photo(library640, library1280, 1280, "The red State Central Library building in Cubbon Park, Bengaluru", "The State Central Library in Cubbon Park, Bengaluru."),
  "/accounts-tuition-bangalore": photo(accounts640, accounts1024, 1024, "A handwritten account of charges from Philadelphia, dated 29 December 1849, with six amounts and their total", "An account of charges written by hand in 1849. Six amounts, one total: $22.95. Listing every figure and checking the total is still what accounts is about."),
  "/economics-tuition-bangalore": photo(economics640, economics766, 766, "Share prices and price charts on a trading screen", "Prices that rise and fall with demand and supply: the everyday question economics answers."),
  "/business-studies-tuition-bangalore": photo(business640, business911, 911, "Two people shaking hands across an office desk", "Agreements, partners, customers: business studies is how organisations are run."),
};
