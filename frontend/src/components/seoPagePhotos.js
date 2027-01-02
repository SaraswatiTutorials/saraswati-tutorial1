// The photo at the top of each page of pages/SeoPage.jsx: an area page shows its own area (the
// photos of the areas page, with their credits), the others a photo the site already has.
import { AREA_PHOTOS, placeOf } from "./areas/photos";
import { BOARD_PHOTOS } from "./boards/photos";
import { PHOTOS } from "./resources/photos";

const areaPath = (name) => `/home-tuition-${name.toLowerCase().replace(/\W+/g, "-")}`;
const areaPhoto = ([name, { alt, by, licence, terms, page }]) => [
  areaPath(name),
  { src: placeOf(name), width: 960, height: 720, alt, caption: `${name}, Bangalore.`, credit: { by, licence, terms, page } },
];

// Keyed by the page's path
export const SEO_PAGE_PHOTOS = {
  "/tuition-services": { ...BOARD_PHOTOS["board-ib-2"], caption: "One tutor, one student, and all the attention on your child." },
  "/class-10-tuition-bangalore": { ...PHOTOS["writing-exam"], caption: "Board marks come from written answers, so Class 10 needs plenty of writing practice." },
  "/class-12-tuition-bangalore": { ...PHOTOS.library, caption: "Class 12 goes better with steady reading all year than with a rush at the end." },
  ...Object.fromEntries(Object.entries(AREA_PHOTOS).map(areaPhoto)),
};
