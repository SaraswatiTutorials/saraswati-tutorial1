// Photos on the Boards pages, all of students and places in India.
// All are free to use under the Unsplash licence, no credit needed. Where each one came
// from (unsplash.com/photos/<id>):
//   board-cbse: M92wusZZ_qg, Yogendra Singh
//   board-cbse-2: nFx5TuNxz64, Swastik Arora
//   board-icse: if9LFoDcAd0, Greater Noida
//   board-icse-2: se5LE9iT0xY, Greater Noida
//   board-karnataka: 5791iBUb8xg, State Central Library, Bengaluru
const files = import.meta.glob("../../assets/boards/board-*.webp", { eager: true, import: "default" });
const file = (name, width) => files[`../../assets/boards/${name}-${width}.webp`];
const photo = (name, height, alt) => ({ src: file(name, 1280), srcSet: `${file(name, 640)} 640w, ${file(name, 1280)} 1280w`, width: 1280, height, alt });

export const BOARD_PHOTOS = {
  "board-cbse": photo("board-cbse", 960, "Girls in school uniform listening in a full classroom"),
  "board-cbse-2": photo("board-cbse-2", 853, "Young students in blue uniforms sitting at their desks"),
  "board-icse": photo("board-icse", 960, "A girl reading a book between library shelves"),
  "board-icse-2": photo("board-icse-2", 853, "A student sitting with an open book in a library"),
  "board-karnataka": photo("board-karnataka", 960, "The red State Central Library building in Cubbon Park, Bengaluru"),
};
