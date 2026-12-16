// "Resources" in the site header. Used by the home page, the Mumbai page and SiteHeader.
// faqHref: where the questions are ("#faqs" on a home page).
import { NavDropdown, NavMobileMenu } from "./NavMenu";
import { RESOURCE_LINKS } from "./links";

const foot = (href) => ({ href, label: "Questions parents ask (FAQ)" });

export const ResourcesDropdown = ({ faqHref, ...rest }) => <NavDropdown id="resources-menu" label="Resources" links={RESOURCE_LINKS} foot={foot(faqHref)} {...rest} />;
export const ResourcesMobileMenu = ({ faqHref, onPick }) => <NavMobileMenu label="Resources" links={RESOURCE_LINKS} foot={foot(faqHref)} onPick={onPick} />;
