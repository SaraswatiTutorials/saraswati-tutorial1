// The pages in the Boards menu (site header, mobile menu and the pages themselves)
import cbse from "../../assets/boards/menu-cbse.webp";
import icse from "../../assets/boards/menu-icse.webp";
import karnataka from "../../assets/boards/menu-karnataka.webp";

export const BOARD_LINKS = [
  { id: "cbse", to: "/cbse-tuition-bangalore", title: "CBSE", text: "NCERT books, Classes 1 to 12", photo: cbse },
  { id: "icse", to: "/icse-tuition-bangalore", title: "ICSE and ISC", text: "Strong English, three sciences", photo: icse },
  { id: "karnataka", to: "/karnataka-state-board-tuition-bangalore", title: "Karnataka State Board", text: "SSLC, 1st PUC and 2nd PUC", photo: karnataka },
];
