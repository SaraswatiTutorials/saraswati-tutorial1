// Photos on the Boards pages, all of students and places in India.
// All are free to use under the Unsplash licence, no credit needed. Where each one came
// from (unsplash.com/photos/<id>):
//   board-compare: I4lLt9g8i3k, CIMT Hooghly (topic-tutors, resources)
//   board-icse: if9LFoDcAd0, Greater Noida
//   board-icse-2: the reading picture of the tutor pages (tutor-reading)
//   board-igcse: AQGJ8dF-MTU, Sanket Mishra
//   board-ib: YhfxJpa_Ch0, Praveen Gupta (library, resources)
//   board-ib-2: the lesson picture of the home page. CBSE, ICSE and IGCSE also use resources/photos.js
//   board-karnataka: 5791iBUb8xg, State Central Library, Bengaluru
//   board-nios: 0sxfygVgCHY, Anik Mandal, Mumbai
//   board-nios-2: mGDUKNkIs6w, Shantanu Kumar
import reading640 from "../../assets/tutors/tutor-reading-640.webp";
import reading1280 from "../../assets/tutors/tutor-reading-1280.webp";

const files = import.meta.glob("../../assets/boards/board-*.webp", { eager: true, import: "default" });
const file = (name, width) => files[`../../assets/boards/${name}-${width}.webp`];
const photo = (name, height, alt) => ({ src: file(name, 1280), srcSet: `${file(name, 640)} 640w, ${file(name, 1280)} 1280w`, width: 1280, height, alt });

export const BOARD_PHOTOS = {
  "board-compare": photo("board-compare", 960, "A teacher in a sari with students in uniform at their desks"),
  "board-icse": photo("board-icse", 960, "A girl reading a book between library shelves"),
  "board-icse-2": { src: reading1280, srcSet: `${reading640} 640w, ${reading1280} 1280w`, width: 1280, height: 960, alt: "A smiling girl in glasses reading a book" },
  "board-igcse": photo("board-igcse", 960, "A student with headphones working on a laptop on a campus bench"),
  // Wikimedia Commons, shown with a credit at the end of the page. The first one is upright (3:5)
  "board-igcse-class": { src: file("board-igcse-class", 960), srcSet: `${file("board-igcse-class", 480)} 480w, ${file("board-igcse-class", 960)} 960w`, width: 960, height: 1600, alt: "A teacher leaning over to check a student's work in a classroom", credit: { by: "Jag Hayer", licence: "CC BY-SA 4.0", terms: "https://creativecommons.org/licenses/by-sa/4.0/", page: "https://commons.wikimedia.org/wiki/File:SSISClassroom1.jpg" } },
  "board-nios-class": { ...photo("board-nios-class", 960, "Students in shirts and ties listening in class"), credit: { by: "Bfit College", licence: "CC BY-SA 4.0", terms: "https://creativecommons.org/licenses/by-sa/4.0/", page: "https://commons.wikimedia.org/wiki/File:BFIT_Placement.jpg" } },
  "board-ib": photo("board-ib", 960, "A student reading a book under the lamps of a library"),
  "board-ib-2": photo("board-ib-2", 853, "A tutor and a teenage student working through a book together"),
  "board-karnataka": photo("board-karnataka", 960, "The red State Central Library building in Cubbon Park, Bengaluru"),
  "board-nios": photo("board-nios", 960, "A young man sitting on the grass beside a stack of books"),
  "board-nios-2": photo("board-nios-2", 853, "A girl writing in a large notebook outdoors"),
};
