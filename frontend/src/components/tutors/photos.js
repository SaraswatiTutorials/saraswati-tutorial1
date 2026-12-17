// Photos on the Tutors pages. All are free to use under the Unsplash licence, no credit
// needed. Where each one came from (unsplash.com/photos/<id>):
//   tutor-board: T9LhTBUg5nY, Fotos
//   tutor-laptop: 3S0Ucv4BDCk, Amit Ranjan
//   tutor-home: 6c86TCPmNRQ, Ronald Felton
//   tutor-online: TLdmnQz4Pns, Fotos
//   tutor-reading: upn798iEEYM, Vikas Makwana
const files = import.meta.glob("../../assets/tutors/*-*0.webp", { eager: true, import: "default" });
const file = (name, width) => files[`../../assets/tutors/${name}-${width}.webp`];
// All 4:3, 640 and 1280 wide
const photo = (name, alt) => ({ src: file(name, 1280), srcSet: `${file(name, 640)} 640w, ${file(name, 1280)} 1280w`, width: 1280, height: 960, alt });

export const TUTOR_PHOTOS = {
  "tutor-board": photo("tutor-board", "A teacher writing on a blackboard"),
  "tutor-laptop": photo("tutor-laptop", "A young man smiling, with a laptop on his knees"),
  "tutor-home": photo("tutor-home", "A tutor helping a young boy with his work at a table"),
  "tutor-online": photo("tutor-online", "A young man at his desk with a laptop, a book and a globe"),
  "tutor-reading": photo("tutor-reading", "A young woman in glasses reading a book"),
};
