// "Boards" in the site header: a page for each board, and the page that compares them.
// The pages are about tuition in Bangalore, so the Mumbai header keeps its plain link.
import { NavDropdown, NavMobileMenu } from "../resources/NavMenu";
import { BOARD_LINKS } from "./links";
import { BOARDS_HUB_PATH } from "../../seo/routes";

const FOOT = { to: BOARDS_HUB_PATH, label: "Not sure? Compare all six boards" };

export const BoardsDropdown = (props) => <NavDropdown id="boards-menu" label="Boards" links={BOARD_LINKS} foot={FOOT} wide {...props} />;
export const BoardsMobileMenu = ({ onPick }) => <NavMobileMenu label="Boards" links={BOARD_LINKS} foot={FOOT} onPick={onPick} />;
