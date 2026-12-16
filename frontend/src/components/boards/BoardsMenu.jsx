// "Boards" in the site header: a page for each board.
// The pages are about tuition in Bangalore, so the Mumbai header keeps its plain link.
import { NavDropdown, NavMobileMenu } from "../resources/NavMenu";
import { BOARD_LINKS } from "./links";

export const BoardsDropdown = (props) => <NavDropdown id="boards-menu" label="Boards" links={BOARD_LINKS} wide {...props} />;
export const BoardsMobileMenu = ({ onPick }) => <NavMobileMenu label="Boards" links={BOARD_LINKS} onPick={onPick} />;
