import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

// The site changes pages without reloading, so the browser would keep the old page's scroll
// position: a link clicked at the bottom of one page opened the next page at its bottom.
// - A new page opens at its top. A link to a section (/#faqs) goes to that section; pages that
//   build the section later (the home page) also scroll to it themselves.
// - Back and Forward return to where the visitor was on that page. The browser tries this
//   itself, but while the old page is still on screen, so it stops short on a longer page.

const places = new Map(); // history entry -> how far down the visitor was

export default function ScrollToTop() {
  const { pathname, hash, key } = useLocation();
  const navigation = useNavigationType();
  const now = useRef({ key, popping: false, pathname });

  // Keep the place of the page on screen up to date. Not between Back and the old page
  // appearing: the browser's own attempt in that moment would overwrite the right place.
  useEffect(() => {
    let frame = 0;
    const save = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        if (!now.current.popping) places.set(now.current.key, window.scrollY);
      });
    };
    const popping = () => { now.current.popping = true; };
    window.addEventListener("scroll", save, { passive: true });
    window.addEventListener("popstate", popping);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", save);
      window.removeEventListener("popstate", popping);
    };
  }, []);

  useLayoutEffect(() => {
    const newPage = now.current.pathname !== pathname;
    now.current.key = key;
    now.current.pathname = pathname;
    now.current.popping = false;

    if (navigation === "POP") {
      const place = places.get(key);
      if (place === undefined) return undefined; // a page from before this visit: the browser decides
      // The page may still be growing (pictures, lists from the server): try again for a moment,
      // unless the visitor starts scrolling first
      let tries = 0;
      let frame = 0;
      let stopped = false;
      const stop = () => { stopped = true; };
      const reach = () => {
        if (stopped) return;
        window.scrollTo(0, place);
        if (Math.abs(window.scrollY - place) > 2 && tries++ < 60) frame = window.requestAnimationFrame(reach);
      };
      const events = ["wheel", "touchstart", "keydown", "mousedown"];
      events.forEach((type) => window.addEventListener(type, stop, { passive: true, once: true }));
      reach();
      return () => {
        window.cancelAnimationFrame(frame);
        events.forEach((type) => window.removeEventListener(type, stop));
      };
    }

    // A link on the same page (a filter in ?query, a #section) keeps the page as it is
    if (!newPage) return undefined;
    const section = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    if (section) section.scrollIntoView();
    else window.scrollTo(0, 0);
    return undefined;
    // Every step in history has its own key; hash and navigation are read for that step
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return null;
}
