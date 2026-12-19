// A menu in the site header, with a photo for each page or without: a dropdown on wide
// screens, a folding list in the mobile menu. Used for Boards, Resources, About Us and Tutors.
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronDown } from "lucide-react";

const onPage = (pathname, to) => pathname === to || pathname.startsWith(`${to}/`);

function Items({ links, onPick }) {
  const { pathname } = useLocation();
  return links.map((link, index) => (
    <Link
      key={link.to}
      to={link.to}
      onClick={onPick}
      className={`desk-menu-item${link.photo ? "" : " is-plain"}`}
      style={{ "--tilt": index % 2 ? "1.8deg" : "-2deg" }}
      aria-current={onPage(pathname, link.to) ? "page" : undefined}
    >
      {link.photo && <img src={link.photo} alt="" width="84" height="63" loading="lazy" />}
      <span>
        <strong>{link.title}</strong>
        <small>{link.text}</small>
      </span>
    </Link>
  ));
}

// foot: the link under the list, { to } for a page or { href } for a section
function Foot({ foot, onPick }) {
  if (!foot) return null;
  return foot.to
    ? <Link to={foot.to} onClick={onPick} className="desk-menu-foot">{foot.label}</Link>
    : <a href={foot.href} onClick={onPick} className="desk-menu-foot">{foot.label}</a>;
}

// id: for the button and its list. wide: the list in two columns. active and underline:
// the home pages mark the section being read.
export function NavDropdown({ id, label, links, foot, wide = false, active = false, underline = null }) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef(null);
  const closeTimer = useRef(null);
  const { pathname } = useLocation();
  const isActive = active || links.some((link) => onPage(pathname, link.to)) || Boolean(foot?.to && onPage(pathname, foot.to));

  useEffect(() => {
    if (!isOpen) return undefined;
    const onPointer = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setIsOpen(false);
    };
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      ref.current?.querySelector("button")?.focus();
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen]);
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  // A mouse opens the menu by pointing at it; touch and keyboard use the button
  const point = (event, open) => {
    if (event.pointerType !== "mouse") return;
    clearTimeout(closeTimer.current);
    if (open) setIsOpen(true);
    else closeTimer.current = setTimeout(() => setIsOpen(false), 180);
  };
  const close = () => setIsOpen(false);

  return (
    <div
      ref={ref}
      className="relative z-30 inline-block select-none"
      onPointerEnter={(event) => point(event, true)}
      onPointerLeave={(event) => point(event, false)}
      onBlur={(event) => { if (event.relatedTarget && !ref.current?.contains(event.relatedTarget)) close(); }}
    >
      <button
        type="button"
        onClick={(event) => setIsOpen((open) => (event.detail > 0 && window.matchMedia("(hover: hover)").matches ? true : !open))}
        aria-expanded={isOpen}
        aria-controls={id}
        className={`relative flex shrink-0 cursor-pointer items-center gap-0 min-[85rem]:gap-0.5 min-[90rem]:gap-1 whitespace-nowrap py-1.5 font-bold transition duration-300 ${
          isActive ? "font-extrabold text-blue-600 dark:text-blue-400" : "text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
        }`}
      >
        <span>{label}</span>
        <ChevronDown className={`h-3 w-3 min-[90rem]:h-3.5 min-[90rem]:w-3.5 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`} aria-hidden="true" />
        {isActive && underline}
      </button>

      {isOpen && (
        // The padding keeps the menu open while the mouse crosses the gap to it
        <div id={id} className={`absolute left-1/2 top-full -translate-x-1/2 pt-3 ${wide ? "w-[664px]" : "w-[352px]"}`} data-own-colors>
          <div className="desk desk-menu p-2 animate-fadeIn">
            <div className={wide ? "grid grid-cols-2 gap-x-1" : undefined}><Items links={links} onPick={close} /></div>
            <Foot foot={foot} onPick={close} />
          </div>
        </div>
      )}
    </div>
  );
}

export function NavMobileMenu({ label, links, foot, onPick }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="flex flex-col">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="flex items-center justify-between py-2 text-left font-bold text-slate-800 dark:text-slate-100"
      >
        <span>{label}</span>
        <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform duration-200 dark:text-slate-400 ${isOpen ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {isOpen && (
        <div className="desk desk-menu my-2 p-2 animate-fadeIn" data-own-colors>
          <Items links={links} onPick={onPick} />
          <Foot foot={foot} onPick={onPick} />
        </div>
      )}
    </div>
  );
}
