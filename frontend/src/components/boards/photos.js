// Photos on the Boards pages, all of students and places in India.
// All are free to use under the Unsplash licence, no credit needed. Where each one came
// from (unsplash.com/photos/<id>):
//   board-compare: FOLReFbwgLI, Dhule, Maharashtra
//   board-cbse: M92wusZZ_qg, Yogendra Singh
//   board-cbse-2: nFx5TuNxz64, Swastik Arora
//   board-icse: if9LFoDcAd0, Greater Noida
//   board-icse-2: se5LE9iT0xY, Greater Noida
//   board-igcse: AQGJ8dF-MTU, Sanket Mishra
//   board-igcse-2: uA8_uSOxFt4, Sanket Mishra
//   board-ib: LCwo5opgr9M, New Delhi
//   board-ib-2: SPO0ST4nVbY, Chengannur, Kerala
//   board-karnataka: 5791iBUb8xg, State Central Library, Bengaluru
//   board-nios: 0sxfygVgCHY, Anik Mandal, Mumbai
//   board-nios-2: mGDUKNkIs6w, Shantanu Kumar
const files = import.meta.glob("../../assets/boards/board-*.webp", { eager: true, import: "default" });
const file = (name, width) => files[`../../assets/boards/${name}-${width}.webp`];
const photo = (name, height, alt) => ({ src: file(name, 1280), srcSet: `${file(name, 640)} 640w, ${file(name, 1280)} 1280w`, width: 1280, height, alt });

export const BOARD_PHOTOS = {
  "board-compare": photo("board-compare", 960, "Two schoolboys raising their hands in a classroom"),
  "board-cbse": photo("board-cbse", 960, "Girls in school uniform listening in a full classroom"),
  "board-cbse-2": photo("board-cbse-2", 853, "Young students in blue uniforms sitting at their desks"),
  "board-icse": photo("board-icse", 960, "A girl reading a book between library shelves"),
  "board-icse-2": photo("board-icse-2", 853, "A student sitting with an open book in a library"),
  "board-igcse": photo("board-igcse", 960, "A student with headphones working on a laptop on a campus bench"),
  "board-igcse-2": photo("board-igcse-2", 853, "A student typing on a laptop outdoors"),
  "board-ib": photo("board-ib", 960, "Six students laughing together around a table"),
  "board-ib-2": photo("board-ib-2", 853, "Students writing side by side in class"),
  "board-karnataka": photo("board-karnataka", 960, "The red State Central Library building in Cubbon Park, Bengaluru"),
  "board-nios": photo("board-nios", 960, "A young man sitting on the grass beside a stack of books"),
  "board-nios-2": photo("board-nios-2", 853, "A girl writing in a large notebook outdoors"),
};
