import { API_BASE } from "../config";
import { getDeviceType } from "./analytics";

// The review page (/review and /r/<name>): the Google links, and the steps reported to the
// admin panel (Insights → Google Reviews).

// Saraswati Tutorials on Google (same ID in backend/utils/reviewFunnel.js)
const PLACE_ID = "ChIJv0JpYGxayakRuMY3NouHYi8";
export const GOOGLE_REVIEW_URL = `https://search.google.com/local/writereview?placeid=${PLACE_ID}`;
// Google's own list of the accounts signed in on this phone, then the review box
const ACCOUNT_URL = `https://accounts.google.com/AccountChooser?continue=${encodeURIComponent(GOOGLE_REVIEW_URL)}`;

const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
// Inside Instagram, Facebook and similar apps a page opens in the app's own small browser. It does
// not know the person's Google account, so Google asks them to sign in again (and often refuses).
export const IN_APP = /FBAN|FBAV|FB_IAB|Instagram|Line\/|LinkedInApp|Snapchat|; wv\)/i.test(ua);
const ANDROID = /Android/i.test(ua);
/** iPhone apps cannot be told to open Safari: the person has to do it. */
export const MUST_OPEN_BROWSER = IN_APP && !ANDROID;

// On Android the link can ask for Chrome, where the Google account is already signed in
const inChrome = (url) =>
  `intent://${url.replace(/^https:\/\//, "")}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end`;
const linkTo = (url) => (IN_APP && ANDROID ? { href: inChrome(url) } : { href: url, target: "_blank", rel: "noopener noreferrer" });
export const reviewLink = linkTo(GOOGLE_REVIEW_URL);
export const accountLink = linkTo(ACCOUNT_URL);

const newId = () => globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
// Private windows can refuse storage: the visit still counts, with an ID for this opening only
const memory = {};
function keptId(area, key) {
  try {
    const store = area();
    if (!store.getItem(key)) store.setItem(key, newId());
    return store.getItem(key);
  } catch {
    memory[key] ||= newId();
    return memory[key];
  }
}
/** Another person takes the phone: from here on they are counted as a new visitor. */
export function startNextPerson(from) {
  for (const key of Object.keys(memory)) delete memory[key];
  try {
    sessionStorage.removeItem(`review_visit_${from || "direct"}`);
    localStorage.removeItem("review_visitor");
  } catch { /* private window: memory is cleared above */ }
}
const isStaff = () => { try { return Boolean(localStorage.getItem("adminToken")); } catch { return false; } };

/** step: open, google, account or posted */
export function reportStep(step, { from }) {
  fetch(`${API_BASE}/review-funnel/visit`, {
    method: "POST",
    keepalive: true, // still sent when the page gives way to Google
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      step, from, device: getDeviceType(), inApp: IN_APP, staff: isStaff(),
      visit_id: keptId(() => sessionStorage, `review_visit_${from || "direct"}`),
      visitor_id: keptId(() => localStorage, "review_visitor"),
    }),
  }).catch(() => {}); // counting must never get in the way of the review
}
