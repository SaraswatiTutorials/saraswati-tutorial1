// Data a prerendered page was built with (blog list and articles). scripts/prerender.mjs
// writes it into the page as window.__PAGE_DATA__, so React starts with the same text
// that is already on screen and refreshes it from the API quietly.
let serverData = null;

// Only used at build time, by entry-server.jsx
export const setServerData = (data) => { serverData = data; };

export function pageData(path) {
  const data = typeof window === "undefined" ? serverData : window.__PAGE_DATA__;
  return data && data.path === path ? data : null;
}
