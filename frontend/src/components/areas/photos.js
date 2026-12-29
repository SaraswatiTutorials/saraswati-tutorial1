// Pictures of our own 3D city model (model.js and scene.js), taken from the page itself:
// the whole of Bangalore by day and in the evening, shown until the live model is ready.
// Clear backgrounds.
import share from "../../assets/areas/areas-model.jpg";

const files = import.meta.glob("../../assets/areas/*.webp", { eager: true, import: "default" });
const file = (name) => files[`../../assets/areas/${name}.webp`];

export const SHARE_PHOTO = share;
export const POSTERS = [
  { when: "day", wide: file("model-day-wide"), tall: file("model-day-tall"), alt: "A 3D model of Bangalore with its roads, lakes, metro lines, Vidhana Soudha and the areas we serve" },
  { when: "evening", wide: file("model-evening-wide"), tall: file("model-evening-tall"), alt: "The 3D model of Bangalore in the evening, with lights in the windows" },
];
export const placeOf = (name) => file(`place-${name.toLowerCase().replace(/\W+/g, "-")}`);
// A real photo of each area that has its own page, from Wikimedia Commons, cropped to 4:3.
// Most licences ask for the credit, so the page lists these at the bottom.
export const AREA_PHOTOS = {
  "Whitefield": { alt: "Glass office towers and trees at the International Tech Park in Whitefield", title: "ITPL-Whitefield-Bangalore1", by: "PageImp", licence: "CC BY-SA 4.0", terms: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:ITPL-Whitefield-Bangalore1.jpg" },
  "Marathahalli": { alt: "Buses and cars on the Outer Ring Road at Marathahalli bridge", title: "Marathalli Bridge Area 6-7-2008 2-59-38 PM", by: "Amol.Gaitonde", licence: "CC BY-SA 3.0", terms: "https://creativecommons.org/licenses/by-sa/3.0", page: "https://commons.wikimedia.org/wiki/File:Marathalli_Bridge_Area_6-7-2008_2-59-38_PM.jpg" },
  "Electronic City": { alt: "Palm trees and gardens between office buildings in Electronic City", title: "Infosys (4911289492)", by: "Ashwin Kumar", licence: "CC BY-SA 2.0", terms: "https://creativecommons.org/licenses/by-sa/2.0", page: "https://commons.wikimedia.org/wiki/File:Infosys_(4911289492).jpg" },
  "HSR Layout": { alt: "Sunset over Agara Lake, next to HSR Layout", title: "Sunset AgaraLake Bangalore", by: "SukantaBhowmik", licence: "CC BY-SA 4.0", terms: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:Sunset_AgaraLake_Bangalore.jpg" },
  "Indiranagar": { alt: "The Indiranagar metro station sign in Kannada and English", title: "Indiranagar Metro Station Signage", by: "Blu Adi", licence: "CC BY-SA 4.0", terms: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:Indiranagar_Metro_Station_Signage.jpg" },
  "Koramangala": { alt: "The BDA Shopping Complex in Koramangala, behind tall trees", title: "BDA Shopping Complex in Koramangala", by: "Veera.sj", licence: "CC0", terms: "https://creativecommons.org/publicdomain/zero/1.0/deed.en", page: "https://commons.wikimedia.org/wiki/File:BDA_Shopping_Complex_in_Koramangala.JPG" },
  "Sarjapur Road": { alt: "A tall office building with white columns on Sarjapur Road", title: "Wipro Sarjapur office 1077", by: "Rameshng", licence: "CC BY-SA 3.0", terms: "https://creativecommons.org/licenses/by-sa/3.0", page: "https://commons.wikimedia.org/wiki/File:Wipro_Sarjapur_office_1077.jpg" },
  "Jayanagar": { alt: "A shady footpath under old trees in Jayanagar", title: "Jayanagar footpath (2026) 01", by: "Gpkp", licence: "CC BY-SA 4.0", terms: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:Jayanagar_footpath_(2026)_01.jpg" },
  "Bellandur": { alt: "Apartment buildings across the blue water of Kasavanahalli lake, near Bellandur", title: "Kasavanahalli lake", by: "Cherishsantosh", licence: "CC BY-SA 4.0", terms: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:Kasavanahalli_lake.jpg" },
  "Yelahanka": { alt: "The yellow Yelahanka name board beside the railway tracks", title: "Yelahanka Station board", by: "IM3847", licence: "CC BY-SA 4.0", terms: "https://creativecommons.org/licenses/by-sa/4.0", page: "https://commons.wikimedia.org/wiki/File:Yelahanka_Station_board.jpg" },
};
