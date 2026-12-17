// "About Us" in the site header: who we are, how we work and why parents choose us.
// Used by SiteHeader and the home page.
import { NavDropdown, NavMobileMenu } from "../resources/NavMenu";
import { ABOUT_LINKS } from "./links";
import { CONTACT } from "../../seo/site";

const FOOT = { href: `tel:${CONTACT.phones[0].tel}`, label: `Call or WhatsApp ${CONTACT.phones[0].label}` };

export const AboutDropdown = (props) => <NavDropdown id="about-menu" label="About Us" links={ABOUT_LINKS} foot={FOOT} {...props} />;
export const AboutMobileMenu = ({ onPick }) => <NavMobileMenu label="About Us" links={ABOUT_LINKS} foot={FOOT} onPick={onPick} />;
