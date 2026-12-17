// "Tutors" in the site header: pages for tutors who want to teach with us. The foot
// keeps the old link to the tutors on the home page. Used by SiteHeader and the home page.
import { NavDropdown, NavMobileMenu } from "../resources/NavMenu";
import { TUTOR_LINKS } from "./links";

const FOOT = { href: "/#tutors", label: "Meet the tutors on our panel" };

export const TutorDropdown = (props) => <NavDropdown id="tutor-menu" label="Tutors" links={TUTOR_LINKS} foot={FOOT} {...props} />;
export const TutorMobileMenu = ({ onPick }) => <NavMobileMenu label="Tutors" links={TUTOR_LINKS} foot={FOOT} onPick={onPick} />;
