import express from "express";
import AnalyticsLog from "../models/AnalyticsLog.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { resolveGeo } from "../utils/geoLookup.js";
import ParentEnquiry from "../models/ParentEnquiry.js";
import ParentEnquiryDraft from "../models/ParentEnquiryDraft.js";
import { dashboard, ranges, visitList } from "../utils/siteAnalytics.js";

const router = express.Router();

/**
 * POST /api/analytics/log
 * Public endpoint to submit or update visitor log events
 */
router.post("/log", async (req, res) => {
  try {
    const {
      visitor_id,
      session_id,
      city,
      country,
      region,
      source,
      page_visited,
      plan_clicked,
      enquiry_submitted,
      device,
      browser,
      os,
      action,
      time_spent,
      scroll_depth
    } = req.body;

    if (!visitor_id || !session_id || !page_visited) {
      return res.status(400).json({ message: "visitor_id, session_id, and page_visited are required" });
    }

    // Resolve client IP
    let clientIp = req.headers["x-forwarded-for"] || req.socket.remoteAddress;
    if (clientIp) {
      if (clientIp.includes(",")) {
        clientIp = clientIp.split(",")[0].trim();
      }
      if (clientIp.startsWith("::ffff:")) {
        clientIp = clientIp.substring(7);
      }
    }

    // Fallback geolocation lookup on backend if frontend lookup was blocked/failed
    let finalCity = city || "Unknown City";
    let finalRegion = region || "Unknown State";
    let finalCountry = country || "Unknown Country";

    if (!city || city === "Unknown City" || !region || region === "Unknown State") {
      const resolved = await resolveGeo(clientIp);
      if (resolved.city !== "Unknown City") {
        finalCity = resolved.city;
        finalRegion = resolved.region;
        finalCountry = resolved.country;
      }
    }

    // If update_page_view, find the latest page_view log for this session and page, and update it
    if (action === "update_page_view") {
      const latestView = await AnalyticsLog.findOne({
        session_id,
        page_visited,
        action: "page_view"
      }).sort({ createdAt: -1 });

      if (latestView) {
        if (time_spent !== undefined) latestView.time_spent = time_spent;
        if (scroll_depth !== undefined) latestView.scroll_depth = Math.max(latestView.scroll_depth, scroll_depth);
        if (enquiry_submitted !== undefined) latestView.enquiry_submitted = enquiry_submitted;
        if (plan_clicked) latestView.plan_clicked = plan_clicked;
        
        const updated = await latestView.save();
        return res.status(200).json(updated);
      } else if (!time_spent && !scroll_depth) {
        // Nothing to add, and the page view itself is on its way: saving it here counted it twice
        return res.status(204).end();
      } else {
        // Fallback: if not found, create a new one
        const fallbackLog = new AnalyticsLog({
          visitor_id,
          session_id,
          city: finalCity,
          country: finalCountry,
          region: finalRegion,
          source,
          page_visited,
          plan_clicked,
          enquiry_submitted,
          device,
          browser,
          os,
          action: "page_view",
          time_spent: time_spent || 0,
          scroll_depth: scroll_depth || 0,
          ipAddress: clientIp
        });
        const saved = await fallbackLog.save();
        return res.status(201).json(saved);
      }
    }

    // Otherwise, create a new event log
    const newLog = new AnalyticsLog({
      visitor_id,
      session_id,
      city: finalCity,
      country: finalCountry,
      region: finalRegion,
      source: source || "Direct Visit",
      page_visited,
      plan_clicked: plan_clicked || "",
      enquiry_submitted: !!enquiry_submitted,
      device: device || "Desktop",
      browser: browser || "Unknown Browser",
      os: os || "Unknown OS",
      action: action || "page_view",
      time_spent: time_spent || 0,
      scroll_depth: scroll_depth || 0,
      ipAddress: clientIp
    });

    const saved = await newLog.save();
    res.status(201).json(saved);
  } catch (error) {
    console.error("Error logging analytics:", error);
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
});

const LOG_FIELDS = "visitor_id session_id city region country source page_visited plan_clicked device browser os action time_spent scroll_depth createdAt";
// Written by the page itself next to a page view or a sent form: they add nothing to the counts
const NOT_NEEDED = ["homepage_visit", "plans_viewed", "enquiry_started", "form_started", "form_abandoned", "thank_you_viewed", "google_ads_conversion", "ga_generate_lead", "lead_recorded", "backend_validation_success", "join_community_redirect"];
const readLogs = (from, more = "") =>
  AnalyticsLog.find({ createdAt: { $gte: new Date(from) }, action: { $nin: NOT_NEEDED } }).select(`${LOG_FIELDS}${more}`).lean();
const failed = (res, what, error) => {
  console.error(`[Analytics] ${what}:`, error.message);
  res.status(500).json({ message: "Could not load the analytics. Please try again." });
};

/**
 * GET /api/analytics/stats?period=today|7d|30d|90d
 * The admin's Analytics dashboard (utils/siteAnalytics.js says how things are counted)
 */
router.get("/stats", verifyToken(["admin"]), async (req, res) => {
  try {
    const range = ranges(req.query.period);
    const from = new Date(range.before.start);
    const [logs, enquiries, drafts] = await Promise.all([
      readLogs(from),
      ParentEnquiry.find({ createdAt: { $gte: from } }).select("createdAt planType").lean(),
      ParentEnquiryDraft.find({ updatedAt: { $gte: from } }).select("session_id stepReached").lean(),
    ]);
    const visitors = [...new Set(logs.filter((l) => l.createdAt >= range.start).map((l) => l.visitor_id))];
    const seenBefore = new Set(await AnalyticsLog.distinct("visitor_id", { visitor_id: { $in: visitors }, createdAt: { $lt: new Date(range.start) } }));
    res.json(dashboard({ logs, enquiries, drafts, seenBefore, range }));
  } catch (error) { failed(res, "Dashboard", error); }
});

// The parent behind a visitor id, once they sent the enquiry form or started it
async function identities(visitorIds) {
  const [enquiries, drafts] = await Promise.all([
    ParentEnquiry.find({ visitor_id: { $in: visitorIds } }).select("parentName phone email visitor_id").lean(),
    ParentEnquiryDraft.find({ visitor_id: { $in: visitorIds } }).select("emailOrPhone formData.parentName formData.phone formData.email visitor_id").lean(),
  ]);
  const people = {};
  for (const d of drafts) {
    const contact = d.formData?.phone || d.emailOrPhone || "";
    people[d.visitor_id] = { name: d.formData?.parentName || "", phone: contact.includes("@") ? "" : contact, email: d.formData?.email || (contact.includes("@") ? contact : ""), isDraft: true };
  }
  for (const e of enquiries) people[e.visitor_id] = { name: e.parentName || "", phone: e.phone || "", email: e.email || "", isDraft: false };
  return people;
}

/**
 * GET /api/analytics/visits?period=&show=all|enquiry|contact|form|engaged
 * The newest visits, with the parent's name where it is known
 */
router.get("/visits", verifyToken(["admin"]), async (req, res) => {
  try {
    const range = ranges(req.query.period);
    const list = visitList({ logs: await readLogs(range.start, " ipAddress"), range, show: String(req.query.show || "") });
    const people = await identities([...new Set(list.visits.map((v) => v.visitor).filter(Boolean))]);
    res.json({ ...list, visits: list.visits.map(({ visitor, ...v }) => ({ ...v, person: people[visitor] || null })) });
  } catch (error) { failed(res, "Visits", error); }
});

export default router;
