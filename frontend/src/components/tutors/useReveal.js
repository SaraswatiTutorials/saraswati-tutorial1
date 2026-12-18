import { useEffect, useRef, useState } from "react";

// For a small animation when a part of the page scrolls into view.
// state: "shown" (the prerendered page, no motion, or already on screen), "waiting" (below
// the screen, hidden by the page's CSS until it is reached) or "seen" (play the animation).
export function useReveal() {
  const ref = useRef(null);
  const [state, setState] = useState("shown");
  useEffect(() => {
    const node = ref.current;
    if (!node || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    if (node.getBoundingClientRect().top < window.innerHeight) return undefined;
    setState("waiting");
    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setState("seen");
      watcher.disconnect();
    }, { rootMargin: "0px 0px -15% 0px" });
    watcher.observe(node);
    return () => watcher.disconnect();
  }, []);
  return [ref, state];
}
