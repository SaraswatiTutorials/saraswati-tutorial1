import { API_BASE } from "../config";
import { getDeviceType, getTrafficSource } from "./analytics";

// Page Interaction (admin panel → Insights): for every public page a visitor opens, which
// sections were on screen, for how long, and which buttons, links and form boxes were used.
//
// Sections are found by themselves: every <section>, <header>, <footer>, <article> or <form>
// that is not inside another one. The name is the section's heading. To name one yourself,
// add data-section="My name" to it.
//
// Never recorded: what people type or choose in a form. Only the name of the box is sent.

// Logins, dashboards and pages whose address holds a private code (same list in
// backend/utils/pageInteractions.js)
const PRIVATE = /^\/(admin|teacher|parent\/|parent-dashboard|blog-login|tutor-feedback|demo-time|payment|join-community)/;
const BLOCKS = "[data-section], section, header, footer, article, form";
const LAST_PAGE = "interaction_last_page";
const TICK = 1000;
const IDLE_AFTER = 60 * 1000; // no scroll, tap or key for a minute: the visitor is away
const SEND_EVERY = 20 * 1000;
const FORM_BUTTONS = /^(next|back|previous|continue|submit|send|save|edit|skip|start|book|yes|no|close|cancel|clear|upload|add|remove|show|hide|get|use my|find|call|whatsapp|step)\b/i;

let view = null;
let lastActive = 0;
let started = false;

const hideDetails = (value) =>
  String(value || "").replace(/\S+@\S+/g, "•••").replace(/\+?\d(?:[\s-]?\d){5,}/g, "•••").replace(/\s+/g, " ").trim();
// Headings are often split over lines or spans, which textContent would join ("FindTutors")
const textOf = (el) => hideDetails(el?.innerText || el?.textContent);
const slug = (value) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 50);
const shown = (el) => el.getClientRects().length > 0;
const store = (area, key) => { try { return area().getItem(key); } catch { return null; } };

function pageName(pathname) {
  const host = window.location.hostname;
  if (host.startsWith("tnc.")) return ""; // its pages are links sent to one family
  const path = pathname.replace(/\/+$/, "").toLowerCase() || "/"; // /Partial-verification is the same page
  if (PRIVATE.test(path)) return "";
  return path === "/" && host.startsWith("mumbai.") ? "/mumbai" : path;
}

// While one page gives way to the next, the address, the content and the scroll position
// belong to different pages for a moment: nothing is measured then
const onItsPage = () => view && pageName(window.location.pathname) === view.page;

// The sections on the page now, from top to bottom. Read again every second, because pages
// load parts later and forms change from step to step.
function findSections() {
  const found = [];
  const used = new Map();
  for (const el of document.querySelectorAll(BLOCKS)) {
    if (el.parentElement?.closest(`${BLOCKS}, [role="dialog"]`) || el.closest('[role="dialog"]') || !shown(el)) continue;
    let key;
    let name;
    if (el.matches("header.sh")) {
      key = "top-menu";
      name = "Top menu";
    } else if (el.matches("footer")) {
      key = "footer";
      name = "Footer";
    } else {
      const heading = [...el.querySelectorAll("h1, h2, h3")].find(shown);
      name = (el.dataset.section || textOf(heading) || el.getAttribute("aria-label") || el.id || "").slice(0, 80);
      key = slug(el.dataset.section || (el.tagName !== "FORM" && el.id) || name);
      if (!key) {
        key = "section";
        name = "Section without a heading";
      }
    }
    const times = (used.get(key) || 0) + 1;
    used.set(key, times);
    found.push({ el, key: times > 1 ? `${key}-${times}` : key, name });
  }
  return found;
}

function recordOf({ key, name }, order) {
  if (!view.sections.has(key)) view.sections.set(key, { key, name, order, seen: false, seconds: 0, clicks: 0 });
  const row = view.sections.get(key);
  row.order = order;
  return row;
}

function tick() {
  if (!view) return;
  const now = Date.now();
  const passed = Math.min(2, (now - view.tickAt) / 1000);
  view.tickAt = now;
  if (document.visibilityState !== "visible" || !onItsPage()) return;

  let main = null;
  let mostPixels = 0;
  findSections().forEach((section, order) => {
    const row = recordOf(section, order);
    if (section.key === "top-menu") return; // it is on screen all the time
    const box = section.el.getBoundingClientRect();
    const pixels = Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0);
    // Seen: half of the section, or a section that fills 40% of the screen
    if (pixels >= Math.min(box.height * 0.5, window.innerHeight * 0.4) && pixels > 0) {
      if (!row.seen) view.changed = true;
      row.seen = true;
    }
    if (pixels > mostPixels) {
      mostPixels = pixels;
      main = row;
    }
  });
  readScroll();
  if (now - lastActive > IDLE_AFTER) return;
  // The second goes to the section that fills most of the screen
  view.seconds += passed;
  if (main) main.seconds += passed;
  view.changed = true;
  if (now - view.sentAt > SEND_EVERY) send();
}

function readScroll() {
  // Kept in pixels: a page that is still loading is short, and would count as read to the end
  view.height = Math.max(1, document.documentElement.scrollHeight);
  view.bottom = Math.max(view.bottom, window.scrollY + window.innerHeight);
}

function send() {
  if (!view || !view.changed) return;
  const visitor = store(() => localStorage, "visitor_id");
  const session = store(() => sessionStorage, "session_id");
  if (!visitor || !session) return;
  view.changed = false;
  view.sentAt = Date.now();
  view.seq += 1;
  const body = {
    view_id: view.id, seq: view.seq, visitor_id: visitor, session_id: session,
    page: view.page, prevPage: view.prevPage, device: getDeviceType(), source: getTrafficSource(),
    staff: Boolean(store(() => localStorage, "adminToken")),
    seconds: Math.round(view.seconds), scroll: Math.min(100, Math.round((view.bottom / view.height) * 100)), lastField: view.lastField,
    sections: [...view.sections.values()].map((s) => ({ ...s, seconds: Math.round(s.seconds) })),
    actions: [...view.actions.values()],
  };
  fetch(`${API_BASE}/page-interactions`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: true,
  }).catch(() => {}); // never in the visitor's way
}

function add(el, action) {
  const sections = findSections();
  const order = sections.findIndex((s) => s.el.contains(el));
  const row = order >= 0 ? recordOf(sections[order], order) : null;
  if (row && action.kind !== "field") {
    row.clicks += 1;
    if (row.key !== "top-menu") row.seen = true;
  }
  const id = JSON.stringify([row?.key, action.kind, action.label, action.to]);
  const saved = view.actions.get(id);
  if (saved) saved.count += 1;
  else view.actions.set(id, { section: row?.key || "", to: "", ...action, count: 1 });
  view.changed = true;
}

function linkTarget(link) {
  const href = link.getAttribute("href") || "";
  if (/^tel:/i.test(href)) return { kind: "call" };
  if (/^mailto:/i.test(href)) return { kind: "email" };
  if (/wa\.me|whatsapp\.com/i.test(href)) return { kind: "whatsapp" };
  try {
    const url = new URL(href, window.location.href);
    return { kind: "link", to: url.origin === window.location.origin ? url.pathname : url.hostname };
  } catch {
    return { kind: "link" };
  }
}

const KIND_NAMES = { call: "Call", email: "Email", whatsapp: "WhatsApp", link: "Link", button: "Button" };

function onClick(event) {
  active();
  if (!onItsPage()) return;
  const el = event.target.closest?.('a[href], button, summary, [role="button"], input[type="submit"]');
  if (!el) return;
  const action = el.matches("a[href]") ? linkTarget(el) : { kind: "button" };
  let label = (hideDetails(el.getAttribute("aria-label")) || textOf(el) || hideDetails(el.title)).slice(0, 60);
  // Inside a form or a pop-up a button's text can be the visitor's own answer (a class, an address)
  if (action.kind === "button" && el.closest('form, [role="dialog"]') && !FORM_BUTTONS.test(label)) label = "A choice in the form";
  add(el, { ...action, label: label || KIND_NAMES[action.kind] });
}

function onFocus(event) {
  const el = event.target;
  if (!onItsPage() || !el.matches?.("input, select, textarea") || /^(hidden|submit|button|reset)$/.test(el.type)) return;
  // Its label is linked to it, around it, or just above it
  let label = textOf(el.labels?.[0]);
  for (let box = el.parentElement, i = 0; !label && box && i < 4; box = box.parentElement, i += 1) {
    if (box.matches("form") || box.querySelectorAll("input, select, textarea").length > 1) break;
    label = textOf(box.querySelector("label"));
  }
  label = (label || hideDetails(el.getAttribute("aria-label")) || el.name || hideDetails(el.placeholder) || "Box without a name")
    .replace(/\s*\*\s*/g, " ").trim().slice(0, 60);
  view.lastField = label;
  add(el, { kind: "field", label });
}

const active = () => { lastActive = Date.now(); };

/** Called by AnalyticsTracker each time a page opens. */
export function startPageInteraction(pathname) {
  // A page left within a second is not a visit (a redirect, or React's double run in
  // development): the page before it stays the previous page
  const skipped = view && !view.seconds && !view.actions.size ? view : null;
  if (view && !skipped) send();
  view = null;
  const page = pageName(pathname);
  // Kept in the tab, so it is still known after a full page load
  const before = skipped ? skipped.prevPage : store(() => sessionStorage, LAST_PAGE) || "";
  if (page) {
    const now = Date.now();
    const id = `p_${now.toString(36)}${Math.random().toString(36).slice(2, 12)}`;
    view = {
      id, seq: 0, page, prevPage: before === page ? "" : before, seconds: 0, bottom: 0, height: 1, lastField: "", sections: new Map(), actions: new Map(),
      changed: true, tickAt: now, sentAt: now - SEND_EVERY + 4000, // the first update after about 4 seconds
    };
    active();
  }
  try { sessionStorage.setItem(LAST_PAGE, page); } catch { /* storage is off */ }

  if (started) return;
  started = true;
  // Capture: runs before a link changes the page
  document.addEventListener("click", onClick, true);
  document.addEventListener("focusin", onFocus);
  for (const type of ["scroll", "keydown", "touchstart", "mousemove"]) window.addEventListener(type, active, { passive: true });
  window.addEventListener("scroll", () => { if (onItsPage()) readScroll(); }, { passive: true });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") send(); });
  window.addEventListener("pagehide", send);
  window.setInterval(tick, TICK);
}
