// Photos on the Tutors pages. tutor-board is from Wikimedia Commons and needs its credit.
// tutor-home is the lesson picture of the home page. The others are free to use under the
// Unsplash licence, no credit needed. Where each one came from (unsplash.com/photos/<id>):
//   tutor-online: TLdmnQz4Pns, Fotos
//   tutor-reading: upn798iEEYM, Vikas Makwana
// tutor-suit was given by the Saraswati Tutorials team; its white background was made light blue.
const files = import.meta.glob("../../assets/tutors/*-*0.webp", { eager: true, import: "default" });
const file = (name, width) => files[`../../assets/tutors/${name}-${width}.webp`];
// All 4:3, 640 and 1280 wide
const photo = (name, alt, credit) => ({ src: file(name, 1280), srcSet: `${file(name, 640)} 640w, ${file(name, 1280)} 1280w`, width: 1280, height: 960, alt, credit });

export const TUTOR_PHOTOS = {
  "tutor-board": photo("tutor-board", "A teacher holding something up to show his class, and the students looking up at it", { by: "Parag Gore", licence: "CC BY-SA 4.0", terms: "https://creativecommons.org/licenses/by-sa/4.0/", page: "https://commons.wikimedia.org/wiki/File:Curiosity_at_peak.jpg" }),
  // Upright, unlike the others
  "tutor-suit": { src: file("tutor-suit", 840), srcSet: `${file("tutor-suit", 420)} 420w, ${file("tutor-suit", 840)} 840w`, width: 840, height: 1064, alt: "A smiling young man in a navy jacket and white shirt, with his arms folded" },
  "tutor-home": photo("tutor-home", "A home tutor and a student working through a maths book at the study table"),
  "tutor-online": photo("tutor-online", "A young man at his desk with a laptop, a book and a globe"),
  "tutor-reading": photo("tutor-reading", "A young woman in glasses reading a book"),
};
