// Meta (Facebook) Pixel: tells Meta Ads how many people visit, fill the parent enquiry
// form or the partial tutor form and send it, so ads reach people likely to do the same.
// See the events in Meta Events Manager → Data sources → the pixel below.
//
//   PageView               every public page
//   Parent enquiry form (/parent-enquiry):
//   EnquiryStep1Done       parent details filled in (step 1)
//   EnquiryStep2Done       student details filled in (step 2)
//   Lead                   enquiry sent, with the monthly fee of the chosen plan as its value
//   Partial tutor form (/partial-verification):
//   TutorFormStarted       first answer given
//   CompleteRegistration   form sent. The form tells tutors their details are seen only by
//                          our team, so none of their answers go with it.
//
// Never send names, phone numbers, emails, addresses or details about a child: Meta's
// terms do not allow it, and parents have not agreed to it.
//
// To test on this computer: open the site on localhost and the browser console (F12). Each
// event is written there as "Meta Pixel (local test, not sent)"; nothing goes to Meta.
const PIXEL_ID = String(import.meta.env.VITE_META_PIXEL_ID || "1836791570706069").trim();

// Only the live site, so local runs and preview copies never add to the numbers.
// tnc. is left out: its pages are links sent to one family.
function liveSite() {
  const host = window.location.hostname;
  return /(^|\.)saraswatitutorials?\.com$/.test(host) && !host.startsWith("tnc.");
}

// Logins, dashboards and pages whose address holds a private link code send nothing
const PRIVATE = /^\/(admin|teacher|parent\/|blog-login|tutor-feedback|demo-time|payment|join-community)/;
// Nor does a page whose address carries someone's details or a code (the pixel sends the address)
const PERSONAL_QUERY = /[?&](phone|mobile|whatsapp|email|token)=/i;

// localhost only: the console instead of Meta, so local tests never add to the numbers
const localTest = () => ["localhost", "127.0.0.1"].includes(window.location.hostname);

let loaded = false;

function load() {
  if (loaded || !PIXEL_ID) return loaded;
  if (localTest()) {
    loaded = true;
    window.fbq = (...args) => console.info("%cMeta Pixel (local test, not sent)", "color:#1877f2;font-weight:bold", ...args);
    window.fbq("init", PIXEL_ID);
    return true;
  }
  if (!liveSite()) return false;
  loaded = true;
  // Meta's base code (Events Manager → Install code). Its PageView is sent by metaPageView.
  /* eslint-disable */
  !function(f,b,e,v,n,t,s)
  {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};
  if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
  n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];
  s.parentNode.insertBefore(t,s)}(window,document,'script',
  'https://connect.facebook.net/en_US/fbevents.js');
  /* eslint-enable */
  // The pixel would count every change of address in the app by itself, private pages too.
  // metaPageView sends them instead, which needs the second setting: without it the pixel
  // sends one PageView per page load.
  window.fbq.disablePushState = true;
  window.fbq.allowDuplicatePageViews = true;
  // No automatic button-click events: the pixel would send a button's text, and the
  // location button on both forms shows the address and pincode once a place is saved
  window.fbq("set", "autoConfig", false, PIXEL_ID);
  window.fbq("init", PIXEL_ID);
  return true;
}

const isPrivate = (path) => PRIVATE.test(path) || PERSONAL_QUERY.test(window.location.search);

// Called by AnalyticsTracker on every page. The pixel starts on the first public page.
// Moving from there to a private page loads that page afresh, without the pixel: the
// pixel cannot be switched off once loaded (its "consent revoke" only holds events back
// until the next "grant"), and it reports button clicks by itself.
export function metaPageView(path) {
  if (isPrivate(path)) {
    if (loaded) window.location.reload();
    return;
  }
  if (load()) window.fbq("track", "PageView");
}

function send(kind, name, params, eventId) {
  if (!loaded || isPrivate(window.location.pathname)) return;
  window.fbq(kind, name, params, eventId ? { eventID: eventId } : undefined);
}

// Sends once a visit (until forget(key)), so going back and forth counts once
function once(key, sendIt) {
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    // Private browsing without storage: send it anyway
  }
  sendIt();
}

function forget(...keys) {
  try {
    keys.forEach((key) => sessionStorage.removeItem(key));
  } catch {
    // Nothing to clear
  }
}

// ─── Parent enquiry form ──────────────────────────────────────────────────────

const STEP_SENT = (step) => `meta_enquiry_step_${step}`;

// step: the step of the enquiry form just completed (1 or 2)
export function metaEnquiryStep(step) {
  if (step !== 1 && step !== 2) return;
  once(STEP_SENT(step), () => send("trackCustom", `EnquiryStep${step}Done`, { form: "Parent enquiry" }));
}

// The enquiry was saved. enquiryId: its id from the server, so a server-side copy of
// this event can be matched with it later. quote: the form's fee quote for the plan.
export function metaLead({ enquiryId, quote, plan, mode, city, students }) {
  const monthlyFee = Number(quote?.monthlyPayable);
  send(
    "track",
    "Lead",
    {
      content_name: "Parent enquiry",
      ...(monthlyFee > 0 ? { value: monthlyFee, currency: "INR" } : {}),
      plan: plan || "none",
      tuition_mode: mode || "unknown",
      city: city || "unknown",
      students: students || 1,
    },
    enquiryId ? `lead-${enquiryId}` : undefined
  );
  forget(STEP_SENT(1), STEP_SENT(2));
}

// ─── Partial tutor form ───────────────────────────────────────────────────────
// No id goes with these: the form's draft id is the key to the tutor's saved answers, and
// the tutor code signs them in.

const TUTOR_STARTED = "meta_tutor_form_started";

// The tutor gave a first answer
export function metaTutorFormStarted() {
  once(TUTOR_STARTED, () => send("trackCustom", "TutorFormStarted", { form: "Tutor partial form" }));
}

// The form was sent and saved. city: the site the tutor is on (Bangalore or Mumbai).
export function metaTutorSignUp({ city }) {
  send("track", "CompleteRegistration", { content_name: "Tutor partial form", city: city || "unknown" });
  forget(TUTOR_STARTED);
}
