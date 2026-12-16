// The pages in the Boards menu (site header, mobile menu and the pages themselves)
import cbse from "../../assets/boards/menu-cbse.webp";
import icse from "../../assets/boards/menu-icse.webp";
import igcse from "../../assets/boards/menu-igcse.webp";
import ib from "../../assets/boards/menu-ib.webp";
import karnataka from "../../assets/boards/menu-karnataka.webp";
import nios from "../../assets/boards/menu-nios.webp";

export const BOARD_LINKS = [
  { id: "cbse", to: "/cbse-tuition-bangalore", title: "CBSE", text: "NCERT books, Classes 1 to 12", photo: cbse },
  { id: "icse", to: "/icse-tuition-bangalore", title: "ICSE and ISC", text: "Strong English, three sciences", photo: icse },
  { id: "igcse", to: "/igcse-tuition-bangalore", title: "IGCSE", text: "Cambridge, Core and Extended", photo: igcse },
  { id: "ib", to: "/ib-tuition-bangalore", title: "IB", text: "Diploma, MYP and PYP", photo: ib },
  { id: "karnataka", to: "/karnataka-state-board-tuition-bangalore", title: "Karnataka State Board", text: "SSLC, 1st PUC and 2nd PUC", photo: karnataka },
  { id: "nios", to: "/nios-tuition-bangalore", title: "NIOS", text: "Open schooling, 10 and 12", photo: nios },
];
