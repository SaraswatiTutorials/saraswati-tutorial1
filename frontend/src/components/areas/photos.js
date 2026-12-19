// Pictures of our own 3D city model (model.js and scene.js), taken from the page itself:
// the whole of Bangalore by day and in the evening, shown until the live model is ready, and
// a block of the model for each area that has its own page. Clear backgrounds.
import share from "../../assets/areas/areas-model.jpg";

const files = import.meta.glob("../../assets/areas/*.webp", { eager: true, import: "default" });
const file = (name) => files[`../../assets/areas/${name}.webp`];

export const SHARE_PHOTO = share;
export const POSTERS = [
  { when: "day", wide: file("model-day-wide"), tall: file("model-day-tall"), alt: "A 3D model of Bangalore with its roads, lakes, metro lines, Vidhana Soudha and the areas we serve" },
  { when: "evening", wide: file("model-evening-wide"), tall: file("model-evening-tall"), alt: "The 3D model of Bangalore in the evening, with lights in the windows" },
];
export const blockOf = (name) => file(`block-${name.toLowerCase().replace(/\W+/g, "-")}`);
