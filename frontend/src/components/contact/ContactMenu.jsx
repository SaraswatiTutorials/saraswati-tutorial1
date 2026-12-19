// "Contact" in the site header: our numbers, and a page to ask a question.
// Used by SiteHeader and the home page.
import { NavDropdown, NavMobileMenu } from "../resources/NavMenu";
import { CONTACT_LINKS } from "./links";
import { CONTACT } from "../../seo/site";

const FOOT = { href: `tel:${CONTACT.phones[0].tel}`, label: `Call ${CONTACT.phones[0].label}` };

export const ContactDropdown = (props) => <NavDropdown id="contact-menu" label="Contact" links={CONTACT_LINKS} foot={FOOT} {...props} />;
export const ContactMobileMenu = ({ onPick }) => <NavMobileMenu label="Contact" links={CONTACT_LINKS} foot={FOOT} onPick={onPick} />;
