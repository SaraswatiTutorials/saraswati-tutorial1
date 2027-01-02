// The photo at the top of each language, science (on English and Science, beside "How classes are taught"), social science and commerce page.
// English, Hindi and Kannada use photos already on the site (Unsplash licence, listed in
// components/resources/photos.js and components/boards/photos.js). The others are from
// Wikimedia Commons, cut to 4:3. subject-science ("Lab class in progress LFPS.jpg") is in the
// public domain. subject-maths and subject-chemistry are from Unsplash, no credit needed
// (images.unsplash.com/photo-1509228468518-180dd4864904 and photo-1532094349884-543bc11b234d). The rest need a credit, which the page shows under the caption.
import readingTogether640 from "../../assets/resources/reading-together-640.webp";
import readingTogether1280 from "../../assets/resources/reading-together-1280.webp";
import writingNotes640 from "../../assets/resources/writing-notes-640.webp";
import writingNotes1280 from "../../assets/resources/writing-notes-1280.webp";
import library640 from "../../assets/boards/board-karnataka-640.webp";
import library1280 from "../../assets/boards/board-karnataka-1280.webp";
import science640 from "../../assets/subjects/subject-science-640.webp";
import science1280 from "../../assets/subjects/subject-science-1280.webp";
import maths640 from "../../assets/subjects/subject-maths-640.webp";
import maths1280 from "../../assets/subjects/subject-maths-1280.webp";
import physics640 from "../../assets/subjects/subject-physics-640.webp";
import physics1280 from "../../assets/subjects/subject-physics-1280.webp";
import chemistry640 from "../../assets/subjects/subject-chemistry-640.webp";
import chemistry1280 from "../../assets/subjects/subject-chemistry-1280.webp";
import biology640 from "../../assets/subjects/subject-biology-640.webp";
import biology1280 from "../../assets/subjects/subject-biology-1280.webp";
import social640 from "../../assets/subjects/subject-social-640.webp";
import social1280 from "../../assets/subjects/subject-social-1280.webp";
import accounts640 from "../../assets/subjects/subject-accounts-640.webp";
import accounts1280 from "../../assets/subjects/subject-accounts-1280.webp";
import economics640 from "../../assets/subjects/subject-economics-640.webp";
import economics1280 from "../../assets/subjects/subject-economics-1280.webp";
import business640 from "../../assets/subjects/subject-business-640.webp";
import business1280 from "../../assets/subjects/subject-business-1280.webp";

const photo = (small, large, width, alt, caption, credit) => ({ src: large, srcSet: `${small} 640w, ${large} ${width}w`, width, height: Math.round((width * 3) / 4), alt, caption, credit });

// Keyed by the page's path
export const SUBJECT_PHOTOS = {
  "/maths-home-tuition-bangalore": photo(maths640, maths1280, 1280, "Four equations printed on a page", "Maths is learnt one line at a time: write every step, then check it."),
  "/physics-home-tuition-bangalore": photo(physics640, physics1280, 1280, "A teacher drawing physics diagrams on a whiteboard", "A clear diagram is often the first step to the right answer in physics.", { by: "Preply.com Images", licence: "CC BY 2.0", terms: "https://creativecommons.org/licenses/by/2.0/", page: "https://commons.wikimedia.org/wiki/File:Physics_Tutor.jpg" }),
  "/chemistry-home-tuition-bangalore": photo(chemistry640, chemistry1280, 1280, "Glass flasks and beakers on a lab table", "Flasks and beakers: the theory on the page starts on a table like this."),
  "/biology-home-tuition-bangalore": photo(biology640, biology1280, 1280, "Students making notes beside their microscopes in a school biology lab", "Look first, then draw and label: biology is a subject of careful notes.", { by: "Ramkrishna Advani", licence: "CC BY-SA 4.0", terms: "https://creativecommons.org/licenses/by-sa/4.0/", page: "https://commons.wikimedia.org/wiki/File:Biology_Laboratory_of_Contai_Public_School.jpg" }),
  "/english-tuition-bangalore": photo(readingTogether640, readingTogether1280, 1280, "Two young girls reading a book together on a park bench", "Reading together, out loud, is where good English starts."),
  "/science-tuition-bangalore": photo(science640, science1280, 1280, "Students in blazers and their teacher doing an experiment at a long lab table", "Science makes sense when you do it yourself: set it up, watch closely, write it down."),
  "/social-science-tuition-bangalore": photo(social640, social1280, 1280, "A hand holding up a fifty rupee note in front of the stone chariot at Hampi, the same monument printed on the note", "The stone chariot at Hampi, Karnataka, and the ₹50 note that carries its picture. History you can hold in your hand.", { by: "Titofoodie", licence: "CC BY-SA 4.0", terms: "https://creativecommons.org/licenses/by-sa/4.0/", page: "https://commons.wikimedia.org/wiki/File:Hampi_Chariot_DSC01172.jpg" }),
  "/hindi-tuition-bangalore": photo(writingNotes640, writingNotes1280, 1280, "A girl writing in her notebook with a pencil", "Hindi marks are won in the notebook: neat matras, the right gender, the right format."),
  "/kannada-tuition-bangalore": photo(library640, library1280, 1280, "The red State Central Library building in Cubbon Park, Bengaluru", "The State Central Library in Cubbon Park, Bengaluru."),
  "/accounts-tuition-bangalore": photo(accounts640, accounts1280, 1280, "A pile of ten rupee coins", "Every rupee that comes in and every rupee that goes out has its place in the books. That is accounts.", { by: "Ravi Kumar", licence: "CC BY 3.0", terms: "https://creativecommons.org/licenses/by/3.0/", page: "https://commons.wikimedia.org/wiki/File:Coin_(127690727).jpeg" }),
  "/economics-tuition-bangalore": photo(economics640, economics1280, 1280, "A fruit seller at his stall in City Market, Bangalore, behind piles of apples, oranges, grapes and custard apples", "A fruit stall in City Market, Bangalore. Prices here rise and fall with demand and supply: the everyday question economics answers.", { by: "JK Werner", licence: "CC BY 2.0", terms: "https://creativecommons.org/licenses/by/2.0/", page: "https://commons.wikimedia.org/wiki/File:Fruit_stall_at_Bangalore_City_Market.jpg" }),
  "/business-studies-tuition-bangalore": photo(business640, business1280, 1280, "A customer at the counter of a small grocery shop with full shelves", "A grocery shop in a small town in South India. Buying, selling, stock and customers: business studies starts at the shop near your home.", { by: "Ask27", licence: "CC BY-SA 3.0", terms: "https://creativecommons.org/licenses/by-sa/3.0/", page: "https://commons.wikimedia.org/wiki/File:Grocery_Shop_in_a_small_Town_in_South_India_(2).JPG" }),
};
