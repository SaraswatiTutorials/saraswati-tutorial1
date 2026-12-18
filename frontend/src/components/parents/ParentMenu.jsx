// "Parents" in the site header, in the place of the Plans link: pages for parents looking for a
// tutor, Plans & Fees among them. Used by SiteHeader and the home page.
import { NavDropdown, NavMobileMenu } from "../resources/NavMenu";
import { PARENT_LINKS } from "./links";

const FOOT = { to: "/parent-enquiry", label: "Request a tutor now" };

export const ParentDropdown = (props) => <NavDropdown id="parent-menu" label="Parents" links={PARENT_LINKS} foot={FOOT} wide {...props} />;
export const ParentMobileMenu = ({ onPick }) => <NavMobileMenu label="Parents" links={PARENT_LINKS} foot={FOOT} onPick={onPick} />;
