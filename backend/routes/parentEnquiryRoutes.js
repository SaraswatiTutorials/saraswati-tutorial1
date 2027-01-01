import { isParentPhone } from "../utils/parentPhone.js";
import express from "express";
import { plainDocs } from "../utils/plainDocs.js";
import ParentEnquiry from "../models/ParentEnquiry.js";
import ParentEnquiryDraft from "../models/ParentEnquiryDraft.js";
import Attendance from "../models/Attendance.js";
import AnalyticsLog from "../models/AnalyticsLog.js";
import { createLead, updateLead, updateLeadAssignment, syncTutorStats, addOdooChatterMessage } from "../utils/odooService.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { resolveGeo } from "../utils/geoLookup.js";
import { applyPricingPolicy } from "../utils/pricing/submissionValidation.js";
import { nextEnquiryIds } from "../utils/requirementId.js";
import Tutor from "../models/Tutor.js";
import TutorRegistrationDraft from "../models/TutorRegistrationDraft.js";
import Enquiry from "../models/Enquiry.js";
import Booking from "../models/Booking.js";
import BroadcastLog from "../models/BroadcastLog.js";
import { buildTutorOptions, sendTutorOptions, prepareTutorCards, sendTutorCards, chooseCardTemplate } from "../utils/tutorOptionsMessage.js";
import { WAIT_HOURS } from "../utils/topThreeScheduler.js";
import {
  sendWhatsAppToTutor,
  buildBroadcastMessage,
  buildAssignmentMessage,
  buildOnboardingMessage,
  isPermanentFailure,
  getOdooUid,
  callOdooMethod,
  buildRequirementTemplateVarsV3,
  chooseRequirementTemplate,
} from "../utils/whatsappService.js";
import {
  buildCentralizedQuery,
  calculateTutorScore,
  compareTutors,
  parseAddress,
} from "../utils/matchingEngine.js";
import { getRecommendations, buildParamsFromLead } from "../utils/recommendationEngine.js";
import { notifyAdminOfNewEnquiry } from "../utils/adminAlerts.js";
import { sendNowForNewEnquiry } from "../utils/autoReconfirm.js";
import { parseCallUpdate, parseDraftFollowUp } from "../utils/callFollowUp.js";
import { parseEnquiryDetails, deriveEnquiryFields, joinStudentNames } from "../utils/enquiryDetails.js";
import { whatsappNumberOf, separateWhatsappNumber } from "../utils/tutorNumbers.js";
import Assignment from "../models/Assignment.js";
import { termsTemplateName } from "../utils/termsTemplate.js";
import { rejectionCheck } from "../utils/leadStatus.js";
import { buildDemoNotices } from "../utils/demoNotice.js";
import { sendFeedbackLink } from "../utils/tutorFeedback.js";


const router = express.Router();

// Whether an approved tutor hears about a requirement even when nobody ticked
// their onboardingCompleted box. Read per call so Render can change it without
// a redeploy.
function requirementIgnoresOnboarding() {
  return String(process.env.REQUIREMENT_IGNORES_ONBOARDING || "").toLowerCase() === "true";
}

// The matching pipeline is driven by hand from Panel 2 — a member of staff
// presses Shortlist, then Invite, for each enquiry. Setting
// PIPELINE_AUTO_BROADCAST=true goes back to inviting tutors the moment an
// enquiry arrives.
function pipelineAutoBroadcast() {
  return String(process.env.PIPELINE_AUTO_BROADCAST || "").toLowerCase() === "true";
}

function toCoordinate(value) {
  if (value === "" || value == null) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

// ============================================================
// HELPER: Compute tutor statistics from ParentEnquiry records
// ============================================================
async function computeTutorStats(tutor) {
  const assignedLeads = await ParentEnquiry.find({
    $or: [
      { assignedTutorId: tutor._id },
      { assignedTutor: tutor.name },
    ],
  });

  const totalAssignments = assignedLeads.length;
  const demoScheduled = assignedLeads.filter(l => l.status === "Demo Scheduled").length;
  const demoCancelled = assignedLeads.filter(l => l.status === "Demo Cancelled").length;
  const successfullyEnrolled = assignedLeads.filter(l => l.status === "Enrolled" || l.status === "Won").length;
  const activeTuitionCount = successfullyEnrolled;
  const successPercentage = totalAssignments > 0 ? Math.round((successfullyEnrolled / totalAssignments) * 100) : 0;

  return {
    totalAssignments,
    demoScheduled,
    demoCancelled,
    successfullyEnrolled,
    activeTuitionCount,
    successPercentage,
  };
}

// Attendance and assignment records keep their own copy of the student names.
// The edit is already saved, so a failure here is logged rather than reported as a failed save.
async function applyEditToStudentRecords(enquiry, previous) {
  const studentName = joinStudentNames(enquiry.wards);
  if (!studentName || studentName === joinStudentNames(previous.wards)) return;
  try {
    const filter = { parentEnquiryId: enquiry._id };
    await Promise.all([
      Attendance.updateMany(filter, { studentName }),
      Assignment.updateMany(filter, { studentName }),
    ]);
  } catch (err) {
    console.error(`[Edit Enquiry] Could not rename student on records of ${enquiry._id}:`, err.message);
  }
}

// Sends the edited details to the linked Odoo lead in the background (createLead
// updates the existing lead). A failure shows on the lead in the dashboard.
function syncEditedLeadToOdoo(enquiry) {
  setImmediate(async () => {
    let outcome = { odooSyncStatus: "synced", odooSyncError: "" };
    try {
      await createLead({ ...enquiry.toObject(), userType: "parent" });
    } catch (err) {
      console.error(`[Odoo Sync] Edited enquiry ${enquiry.requirementId} failed:`, err.message);
      outcome = { odooSyncStatus: "failed", odooSyncError: err.message || "Unknown Odoo error" };
    }
    await ParentEnquiry.findByIdAndUpdate(enquiry._id, { ...outcome, odooLastSyncAt: new Date() }).catch((err) => {
      console.error(`[Odoo Sync] Could not record sync result for ${enquiry.requirementId}:`, err.message);
    });
  });
}

// =============================================================
// GET all parent enquiries
// GET /api/parent-enquiries
// =============================================================
router.get("/", verifyToken(["admin"]), async (req, res) => {
  try {
    // Synchronize completedClasses and packageStatus with Attendance single source of truth.
    // Leads and the attendance counts (one aggregation for all leads) load at the same time.
    // Optional ?limit=N returns only the newest N leads (used for the dashboard's quick first batch).
    // Without it, every lead is returned exactly as before.
    const limit = Number.parseInt(req.query.limit, 10);
    const leadQuery = ParentEnquiry.find().sort({ createdAt: -1 });
    if (limit > 0) leadQuery.limit(limit);

    const [rows, attendanceSummary] = await Promise.all([
      leadQuery.batchSize(1000).lean(),
      Attendance.aggregate([
        {
          $group: {
            _id: {
              parentEnquiryId: "$parentEnquiryId",
              packageCycle: "$packageCycle",
            },
            count: { $sum: { $cond: [{ $eq: ["$status", "Done"] }, 1, 0] } },
            firstDate: { $min: "$date" },
          },
        },
      ]),
    ]);

    const data = plainDocs(ParentEnquiry, rows);

    const attendanceCounts = new Map();
    const cycleFirstDates = new Map(); // first class date per lead + cycle (a cycle's month starts there)

    for (const row of attendanceSummary) {
      const leadId = String(row._id.parentEnquiryId);
      const cycle = row._id.packageCycle == null ? 1 : row._id.packageCycle;
      const key = `${leadId}:${cycle}`;
      attendanceCounts.set(key, (attendanceCounts.get(key) || 0) + row.count);
      const earlier = cycleFirstDates.get(key);
      if (row.firstDate && (!earlier || row.firstDate < earlier)) cycleFirstDates.set(key, row.firstDate);
    }

    const synchronizedData = await Promise.all(
      data.map(async (lead) => {
        if (
          lead.status === "Enrolled" ||
          lead.assignedTutorId ||
          (lead.totalClasses && lead.totalClasses > 0)
        ) {
          const cycle = lead.currentPackageCycle || 1;
          const total = lead.totalClasses || 12;
          const leadId = String(lead._id);
          const completedCount = attendanceCounts.get(`${leadId}:${cycle}`) || 0;
          const pkgStatus = completedCount >= total && total > 0 ? "completed" : "active";

          if (lead.completedClasses !== completedCount || lead.packageStatus !== pkgStatus) {
            lead.completedClasses = completedCount;
            lead.packageStatus = pkgStatus;
            await ParentEnquiry.updateOne({ _id: lead._id }, { $set: { completedClasses: completedCount, packageStatus: pkgStatus } }).catch(() => {});
          }
        }

        const currentCycleStartDate = cycleFirstDates.get(`${lead._id}:${lead.currentPackageCycle || 1}`) || "";
        return { ...lead, currentCycleStartDate };
      })
    );
    res.json(synchronizedData);
  } catch (error) {
    console.error("Parent enquiry fetch error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// GET archived parent enquiries, newest archive first
// GET /api/parent-enquiries/archived
// =============================================================
router.get("/archived", verifyToken(["admin"]), async (req, res) => {
  try {
    const data = await ParentEnquiry.find({ archived: true }).sort({ archivedAt: -1 });
    res.json(data);
  } catch (error) {
    console.error("Archived enquiry fetch error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// RESTORE an archived parent enquiry
// POST /api/parent-enquiries/:id/restore
// =============================================================
router.post("/:id/restore", verifyToken(["admin"]), async (req, res) => {
  try {
    const enquiry = await ParentEnquiry.findOne({ _id: req.params.id, archived: true });
    if (!enquiry) return res.status(404).json({ message: "Archived enquiry not found" });

    enquiry.archived = false;
    enquiry.archivedAt = null;
    enquiry.archivedBy = "";
    await enquiry.save({ validateBeforeSave: false });
    console.log(`[ParentEnquiry] ${enquiry.requirementId} restored by ${req.user?.email || "admin"}`);
    res.json({ message: "Enquiry restored", enquiry });
  } catch (error) {
    console.error("Parent enquiry restore error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// GET all parent enquiry drafts (incomplete leads)
// GET /api/parent-enquiries/drafts
// =============================================================
router.get("/drafts", verifyToken(["admin"]), async (req, res) => {
  try {
    const drafts = await ParentEnquiryDraft.find().sort({ updatedAt: -1 }).lean();
    res.json(plainDocs(ParentEnquiryDraft, drafts));
  } catch (error) {
    console.error("Draft enquiry fetch error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// GET dashboard totals (counts only — lets the admin dashboard show
// its numbers immediately while the full lists are still loading)
// GET /api/parent-enquiries/dashboard-counts
// =============================================================
router.get("/dashboard-counts", verifyToken(["admin"]), async (req, res) => {
  try {
    const [
      tutorDocs,
      leadDocs,
      drafts,
      tutorDrafts,
      enquiries,
      bookings,
    ] = await Promise.all([
      Tutor.find().select("phone name status createdAt").lean(),
      ParentEnquiry.find().select("phone wards.studentName assignedTutorId createdAt").lean(),
      ParentEnquiryDraft.countDocuments({ resolvedAt: null }),
      TutorRegistrationDraft.countDocuments({}),
      Enquiry.countDocuments({}),
      Booking.countDocuments({}),
    ]);

    // The dashboard shows the same person saved more than once as ONE card, so the totals
    // are counted the same way (same rules as keepUniqueRecords in AdminDashboard.jsx):
    //   Lead  = same phone (last 10 digits) + same student name(s)
    //   Tutor = same phone (last 10 digits) + same name
    // Kept copy: the preferred one if any, otherwise the newest.
    const lastTenDigits = (value) => {
      const digits = String(value || "").replace(/\D/g, "");
      return digits.length >= 10 ? digits.slice(-10) : "";
    };
    const keepUnique = (records, getKey, isPreferred) => {
      const keepers = new Map();
      const unique = [];
      for (const record of records) {
        const key = getKey(record);
        if (!key) {
          unique.push(record);
          continue;
        }
        const current = keepers.get(key);
        const better =
          !current ||
          Number(isPreferred(record)) - Number(isPreferred(current)) ||
          new Date(record.createdAt || 0) - new Date(current.createdAt || 0);
        if (!current || better > 0) keepers.set(key, record);
      }
      return [...unique, ...keepers.values()];
    };

    const uniqueLeads = keepUnique(
      leadDocs,
      (lead) => {
        const phone = lastTenDigits(lead.phone);
        const students = (lead.wards || [])
          .map((ward) => String(ward?.studentName || "").trim().toLowerCase())
          .filter(Boolean)
          .sort()
          .join("|");
        return phone && students ? `${phone}#${students}` : "";
      },
      (lead) => Boolean(lead.assignedTutorId)
    );

    const assignedTutorIds = new Set(
      leadDocs.map((lead) => String(lead.assignedTutorId || "")).filter(Boolean)
    );
    const uniqueTutors = keepUnique(
      tutorDocs,
      (tutor) => {
        const phone = lastTenDigits(tutor.phone);
        const name = String(tutor.name || "").trim().toLowerCase();
        return phone && name ? `${phone}#${name}` : "";
      },
      (tutor) => assignedTutorIds.has(String(tutor._id))
    );

    const tutors = uniqueTutors.length;
    const approvedTutors = uniqueTutors.filter((t) => t.status === "approved").length;
    const rejectedTutors = uniqueTutors.filter((t) => t.status === "rejected").length;
    // Same rule the dashboard uses: pending = no status or status "pending"
    const pendingTutors = uniqueTutors.filter((t) => !t.status || t.status === "pending").length;
    const leads = uniqueLeads.length;

    res.json({
      tutors,
      approvedTutors,
      rejectedTutors,
      pendingTutors,
      leads,
      drafts,
      tutorDrafts,
      enquiries,
      bookings,
    });
  } catch (error) {
    console.error("Dashboard counts fetch error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// GET all broadcast logs (with optional leadId filter)
// GET /api/parent-enquiries/broadcast-logs?leadId=xxx&requirementId=yyy
// =============================================================
router.get("/broadcast-logs", verifyToken(["admin"]), async (req, res) => {
  try {
    const { leadId, requirementId, tutorId, status } = req.query;
    const filter = {};

    if (leadId) filter.leadId = leadId;
    if (requirementId) filter.requirementId = requirementId;
    if (tutorId) filter.tutorId = tutorId;
    if (status) filter.status = status;

    // Optional ?limit=N&skip=M returns one page (used by the dashboard's logs table).
    // Without limit, every matching log is returned exactly as before.
    const limit = Number.parseInt(req.query.limit, 10);
    if (limit > 0) {
      const skip = Math.max(0, Number.parseInt(req.query.skip, 10) || 0);
      const page = await BroadcastLog.find(filter)
        .sort({ time: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean();
      return res.json(page);
    }

    const logs = await BroadcastLog.find(filter).sort({ time: -1 }).lean();
    res.json(logs);
  } catch (error) {
    console.error("Fetch broadcast logs error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// AUTO-SAVE parent enquiry draft
// POST /api/parent-enquiries/draft
// =============================================================
router.post("/draft", async (req, res) => {
  try {
    const {
      emailOrPhone,
      stepReached,
      formData,
      geoInfo,
      ipAddress,
      visitor_id,
      session_id,
      utm_source,
      utm_medium,
      utm_campaign,
      utm_content,
      utm_term,
    } = req.body;

    if (!emailOrPhone) {
      return res.status(400).json({ message: "emailOrPhone is required" });
    }

    let clientIp = req.headers["x-forwarded-for"] || req.socket.remoteAddress;
    if (clientIp) {
      if (clientIp.includes(",")) clientIp = clientIp.split(",")[0].trim();
      if (clientIp.startsWith("::ffff:")) clientIp = clientIp.substring(7);
    }

    let finalIp = ipAddress || clientIp;
    let finalGeo = geoInfo || {};

    // The form auto-saves every few seconds: reuse the location already on the draft
    // instead of looking the IP up again each time
    if (!finalGeo.city || finalGeo.city === "Unknown City") {
      const existing = await ParentEnquiryDraft.findOne({ emailOrPhone: emailOrPhone.trim() })
        .select("geoInfo")
        .lean();
      if (existing?.geoInfo?.city && existing.geoInfo.city !== "Unknown City") finalGeo = existing.geoInfo;
    }

    if (!finalGeo.city || finalGeo.city === "Unknown City") {
      const resolved = await resolveGeo(finalIp);
      if (resolved.city !== "Unknown City") {
        finalGeo = {
          city: resolved.city,
          region: resolved.region,
          postal: resolved.postal,
          country: resolved.country,
          ip: resolved.ip,
          org: resolved.org,
        };
      }
    }

    const draft = await ParentEnquiryDraft.findOneAndUpdate(
      { emailOrPhone: emailOrPhone.trim() },
      {
        $set: {
          formData, geoInfo: finalGeo, ipAddress: finalIp, visitor_id, session_id, utm_source, utm_medium, utm_campaign, utm_content, utm_term,
          // The parent is back on the form, so a draft the team had marked resolved is open again
          resolvedAt: null, resolvedBy: "",
        },
        // The form auto-saves from whatever step is open; keep the furthest step reached
        $max: { stepReached: Number(stepReached) || 1 },
      },
      { new: true, upsert: true }
    );

    res.status(200).json(draft);
  } catch (error) {
    console.error("Draft enquiry save error:", error);
    res.status(400).json({ message: error.message });
  }
});

// =============================================================
// DELETE parent enquiry draft
// DELETE /api/parent-enquiries/drafts/:id
// =============================================================
router.delete("/drafts/:id", verifyToken(["admin"]), async (req, res) => {
  try {
    const draft = await ParentEnquiryDraft.findByIdAndDelete(req.params.id);
    if (!draft) return res.status(404).json({ message: "Draft not found" });
    res.json({ message: "Draft deleted successfully" });
  } catch (error) {
    console.error("Draft enquiry delete error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// FOLLOW-UP on an incomplete draft, from the admin dashboard
// PATCH /api/parent-enquiries/drafts/:id/follow-up   { callStatus?, adminNotes?, resolved? }
// The team's own record: nothing is sent to the parent or to Odoo.
// =============================================================
router.patch("/drafts/:id/follow-up", verifyToken(["admin"]), async (req, res) => {
  try {
    const { update, error } = parseDraftFollowUp(req.body, req.user?.email || "admin");
    if (error) return res.status(400).json({ message: error });

    // timestamps: false keeps updatedAt as the parent's last activity on the form
    const draft = await ParentEnquiryDraft.findByIdAndUpdate(req.params.id, update, {
      new: true, runValidators: true, timestamps: false,
    });
    if (!draft) return res.status(404).json({ message: "Draft not found" });

    res.json(draft);
  } catch (error) {
    console.error("Draft follow-up error:", error);
    res.status(500).json({ message: "Failed to save the call status or note", error: error.message });
  }
});

// =============================================================
// CREATE parent enquiry
// POST /api/parent-enquiries
// =============================================================
router.post("/", async (req, res) => {
  try {
    if (!isParentPhone(req.body?.phone)) {
      return res.status(400).json({ message: "Please enter a valid 10-digit phone number" });
    }

    // Server-side fee check. PRICING_ENFORCEMENT defaults to "off", which saves
    // the submission exactly as before; "log" only reports problems.
    const pricing = applyPricingPolicy(req.body, process.env.PRICING_ENFORCEMENT);
    if (pricing.action === "reject") {
      return res.status(400).json({ message: pricing.message });
    }
    req.body = pricing.body;

    let clientIp = req.headers["x-forwarded-for"] || req.socket.remoteAddress;
    if (clientIp) {
      if (clientIp.includes(",")) clientIp = clientIp.split(",")[0].trim();
      if (clientIp.startsWith("::ffff:")) clientIp = clientIp.substring(7);
    }

    let finalIp = req.body.ipAddress || clientIp;
    let finalGeo = req.body.geoInfo || {};

    if (!finalGeo.city || finalGeo.city === "Unknown City") {
      const resolved = await resolveGeo(finalIp);
      if (resolved.city !== "Unknown City") {
        finalGeo = {
          city: resolved.city,
          region: resolved.region,
          postal: resolved.postal,
          country: resolved.country,
          ip: resolved.ip,
          org: resolved.org,
        };
      }
    }

    req.body.geoInfo = finalGeo;
    req.body.ipAddress = finalIp;

    // Log backend validation success
    try {
      await new AnalyticsLog({
        visitor_id: req.body.visitor_id || "unknown",
        session_id: req.body.session_id || "unknown",
        city: finalGeo.city || "Unknown City",
        region: finalGeo.region || "Unknown State",
        country: finalGeo.country || "Unknown Country",
        source: req.body.utm_source || "Direct",
        page_visited: "/parent-enquiry",
        device: req.body.device || "Desktop",
        browser: req.body.browser || "Unknown Browser",
        os: req.body.os || "Unknown OS",
        ipAddress: finalIp,
        action: "backend_validation_success",
      }).save();
    } catch (logErr) {
      console.error("Failed to log backend validation success:", logErr.message);
    }

    // â”€â”€ Step 1: Generate stable IDs before saving (MongoDB count-based) â”€â”€â”€â”€â”€â”€
    let requirementId = "";
    let websiteStudentId = "";
    try {
      ({ requirementId, websiteStudentId } = await nextEnquiryIds());
      console.log("[ParentEnquiry] Generated IDs:", requirementId, websiteStudentId);
    } catch (seqErr) {
      console.error("[ParentEnquiry] Failed to generate sequential IDs:", seqErr.message);
      const ts = String(Date.now()).slice(-5);
      requirementId = `REQ-${ts}`;
      websiteStudentId = `STU-${ts}`;
    }

    let finalTotalClasses = req.body.totalClasses;
    if ((finalTotalClasses === undefined || finalTotalClasses === null) && req.body.daysPerWeek) {
      finalTotalClasses = Number(req.body.daysPerWeek) * 4;
    }

    // â”€â”€ Step 2: Save to MongoDB FIRST (parent is never blocked by Odoo) â”€â”€â”€â”€â”€â”€â”€
    const enquiry = new ParentEnquiry({
      ...req.body,
      // Saved only when it is a different number from the phone
      whatsapp: separateWhatsappNumber(req.body.whatsapp, req.body.phone),
      area: req.body.area || "",
      pincode: req.body.pincode || "",
      city: req.body.city || "",
      latitude: toCoordinate(req.body.latitude),
      longitude: toCoordinate(req.body.longitude),
      totalClasses: finalTotalClasses,
      status: req.body.status || "New Lead",
      requirementId,
      websiteStudentId,
      odooSyncStatus: "pending",
      odooSyncError: "",
      odooLastSyncAt: null,
    });

    const saved = await enquiry.save();

    // Log database saved successfully
    try {
      await new AnalyticsLog({
        visitor_id: req.body.visitor_id || "unknown",
        session_id: req.body.session_id || "unknown",
        city: finalGeo.city || "Unknown City",
        region: finalGeo.region || "Unknown State",
        country: finalGeo.country || "Unknown Country",
        source: req.body.utm_source || "Direct",
        page_visited: "/parent-enquiry",
        device: req.body.device || "Desktop",
        browser: req.body.browser || "Unknown Browser",
        os: req.body.os || "Unknown OS",
        ipAddress: finalIp,
        action: "database_saved_success",
      }).save();
    } catch (logErr) {
      console.error("Failed to log database saved success:", logErr.message);
    }

    // â”€â”€ Step 3: Clear drafts â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    try {
      const email = req.body.email;
      const phone = req.body.phone;
      const queryList = [];
      if (email) queryList.push({ emailOrPhone: email.trim() });
      if (phone) queryList.push({ emailOrPhone: phone.trim() });
      if (queryList.length > 0) {
        await ParentEnquiryDraft.deleteMany({ $or: queryList });
      }
    } catch (draftErr) {
      console.error("Error clearing draft on submit:", draftErr.message);
    }

    // â”€â”€ Step 4: Trigger auto-broadcast asynchronously â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    if (pipelineAutoBroadcast()) {
      autoBroadcastTutorsForLead(saved).catch(err => {
        console.error("[Auto-Broadcast] Trigger failed:", err.message);
      });
    } else {
      console.log(`[Pipeline] ${requirementId} saved. Manual mode — waiting for the Panel 2 buttons.`);
    }

    // Alert the admin on WhatsApp (non-blocking)
    notifyAdminOfNewEnquiry(saved).catch(err => {
      console.error("[Admin Alert] New enquiry alert failed:", err.message);
    });

    // â”€â”€ Step 5: Sync to Odoo Community asynchronously (non-blocking) â”€â”€â”€â”€â”€â”€â”€â”€â”€
    // Parent gets HTTP 201 immediately. Odoo sync happens in background.
    setImmediate(async () => {
      try {
        const odooRes = await createLead({ ...req.body, requirementId, websiteStudentId, userType: "parent" });
        const odooLeadId = odooRes && typeof odooRes === "object" ? odooRes.id : odooRes;
        const odooReqId = (odooRes && typeof odooRes === "object" && odooRes.requirementId) || requirementId;

        await ParentEnquiry.findByIdAndUpdate(saved._id, {
          odooLeadId: odooLeadId || null,
          requirementId: odooReqId || requirementId,
          odooSyncStatus: odooLeadId ? "synced" : "failed",
          odooSyncError: odooLeadId ? "" : "Odoo returned no lead ID",
          odooLastSyncAt: new Date(),
        });

        console.log(`[Odoo Sync] âœ… Parent enquiry ${requirementId} synced to Odoo Community â†’ Lead #${odooLeadId}`);

        // Re-confirmation to the parent now, not at the next 5-minute sweep.
        if (odooLeadId) {
          sendNowForNewEnquiry(saved._id).then((r) => {
            if (r !== "sent") console.log(`[AutoReconfirm] ${odooReqId}: not sent instantly (${r}).`);
          }).catch((err) => console.error(`[AutoReconfirm] ${odooReqId}: instant send failed:`, err.message));
        }
      } catch (odooErr) {
        console.error(`[Odoo Sync] âŒ Parent enquiry ${requirementId} failed:`, odooErr.message);
        await ParentEnquiry.findByIdAndUpdate(saved._id, {
          odooSyncStatus: "failed",
          odooSyncError: odooErr.message || "Unknown Odoo error",
          odooLastSyncAt: new Date(),
        }).catch(() => {});
      }
    });

    res.status(201).json(saved);

  } catch (error) {
    console.error("Parent enquiry create error:", error);
    res.status(400).json({ message: error.message });
  }
});

// =============================================================
// UPDATE parent enquiry status/notes
// PUT /api/parent-enquiries/:id
// =============================================================
router.put("/:id", verifyToken(["admin"]), async (req, res) => {
  try {
    const allowedUpdates = {
      status: req.body.status,
      adminNotes: req.body.adminNotes,
      nextFollowUpDate: req.body.nextFollowUpDate,
      assignedTutor: req.body.assignedTutor,
      assignedTutorId: req.body.assignedTutorId,
      demoDate: req.body.demoDate,
      demoTime: req.body.demoTime,
      feesFinalized: req.body.feesFinalized,
      finalFees: req.body.finalFees,
      lostReason: req.body.lostReason,
      totalClasses: req.body.totalClasses,
      completedClasses: req.body.completedClasses,
      classSchedule: req.body.classSchedule,
      classDuration: req.body.classDuration,
    };

    if (req.body.assignedTutor !== undefined) {
      if (req.body.assignedTutor && req.body.assignedTutor.trim()) {
        const trimmedTutorName = req.body.assignedTutor.trim();
        const escapedName = trimmedTutorName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const tutor = await Tutor.findOne({
          name: { $regex: new RegExp(`^${escapedName}$`, "i") }
        });
        if (tutor) {
          allowedUpdates.assignedTutorId = tutor._id;
          allowedUpdates.assignedTutor = tutor.name;
        } else if (req.body.assignedTutorId) {
          allowedUpdates.assignedTutorId = req.body.assignedTutorId;
        } else {
          allowedUpdates.assignedTutorId = null;
        }
      } else {
        allowedUpdates.assignedTutorId = null;
      }
    }

    // Rejected needs a note saying why (the dashboard asks for it)
    if (req.body.status !== undefined || req.body.lostReason !== undefined) {
      const current = await ParentEnquiry.findById(req.params.id).select("status lostReason").lean();
      if (!current) return res.status(404).json({ message: "Parent enquiry not found" });
      const check = rejectionCheck(req.body, current);
      if (check.error) return res.status(400).json({ message: check.error });
      allowedUpdates.lostReason = check.lostReason;
    }

    Object.keys(allowedUpdates).forEach(key => {
      if (allowedUpdates[key] === undefined) delete allowedUpdates[key];
    });

    // This update skips the model's save hook, so a change of tutor sets the date here
    if (allowedUpdates.assignedTutorId !== undefined) {
      const before = await ParentEnquiry.findById(req.params.id).select("assignedTutorId").lean();
      if (String(before?.assignedTutorId || "") !== String(allowedUpdates.assignedTutorId || "")) {
        allowedUpdates.tutorAssignedAt = allowedUpdates.assignedTutorId ? new Date() : null;
        allowedUpdates.billingOverride = null;
      }
    }

    const enquiry = await ParentEnquiry.findByIdAndUpdate(
      req.params.id,
      allowedUpdates,
      { new: true, runValidators: true }
    );

    if (!enquiry) return res.status(404).json({ message: "Parent enquiry not found" });

    // Sync status to Odoo
    if (enquiry.odooLeadId && allowedUpdates.status) {
      try {
        await updateLead(enquiry.odooLeadId, { status: allowedUpdates.status });
      } catch (err) {
        console.error("Odoo update lead status error:", err.message);
      }
    }

    res.json(enquiry);
  } catch (error) {
    console.error("Parent enquiry update error:", error);
    res.status(500).json({ message: "Failed to update parent enquiry", error: error.message });
  }
});

// =============================================================
// EDIT parent enquiry details from the dashboard's Edit form
// PATCH /api/parent-enquiries/:id/details
// =============================================================
router.patch("/:id/details", verifyToken(["admin"]), async (req, res) => {
  try {
    const { value: details, error: detailsError } = parseEnquiryDetails(req.body);
    if (detailsError) return res.status(400).json({ message: detailsError });
    if (Object.keys(details).length === 0) return res.status(400).json({ message: "There are no changes to save." });

    const previous = await ParentEnquiry.findById(req.params.id);
    if (!previous) return res.status(404).json({ message: "Parent enquiry not found" });

    const updates = { ...details, ...deriveEnquiryFields(details, previous) };
    // The WhatsApp number is kept only while it differs from the phone number
    if (details.whatsapp !== undefined || details.phone !== undefined) {
      updates.whatsapp = separateWhatsappNumber(details.whatsapp ?? previous.whatsapp, details.phone ?? previous.phone);
    }
    if (previous.odooLeadId) updates.odooSyncStatus = "pending";

    const enquiry = await ParentEnquiry.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!enquiry) return res.status(404).json({ message: "Parent enquiry not found" });

    await applyEditToStudentRecords(enquiry, previous);
    if (enquiry.odooLeadId) syncEditedLeadToOdoo(enquiry);

    res.json(enquiry);
  } catch (error) {
    console.error("Parent enquiry edit error:", error);
    res.status(500).json({ message: "Failed to save the changes", error: error.message });
  }
});

// =============================================================
// CALL STATUS and SPECIAL NOTE from the admin dashboard
// PATCH /api/parent-enquiries/:id/call   { callStatus?, adminNotes? }
// The team's own record: nothing is sent to the parent or to Odoo.
// =============================================================
router.patch("/:id/call", verifyToken(["admin"]), async (req, res) => {
  try {
    const { update, error } = parseCallUpdate(req.body, req.user?.email || "admin");
    if (error) return res.status(400).json({ message: error });

    const enquiry = await ParentEnquiry.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!enquiry) return res.status(404).json({ message: "Parent enquiry not found" });

    res.json(enquiry);
  } catch (error) {
    console.error("Parent enquiry call update error:", error);
    res.status(500).json({ message: "Failed to save the call status or note", error: error.message });
  }
});

// =============================================================
// RETRY / SYNC parent enquiry to Odoo Community CRM
// POST /api/parent-enquiries/:id/sync-odoo
// =============================================================
router.post("/:id/sync-odoo", verifyToken(["admin"]), async (req, res) => {
  try {
    const lead = await ParentEnquiry.findById(req.params.id);
    if (!lead) return res.status(404).json({ message: "Parent enquiry not found" });

    // Ensure stable requirementId & websiteStudentId exist without regenerating
    let requirementId = lead.requirementId;
    let websiteStudentId = lead.websiteStudentId;
    if (!requirementId) {
      // Counting enquiries here reused IDs of other leads; take a fresh one instead
      const fresh = await nextEnquiryIds();
      requirementId = fresh.requirementId;
      lead.requirementId = requirementId;
      if (!websiteStudentId) websiteStudentId = lead.websiteStudentId = fresh.websiteStudentId;
    }
    if (!websiteStudentId) {
      const seq = requirementId.replace(/\D/g, "");
      websiteStudentId = seq ? `STU-${seq.padStart(5, "0")}` : `STU-${String(lead._id).slice(-5).toUpperCase()}`;
      lead.websiteStudentId = websiteStudentId;
    }
    await lead.save({ validateBeforeSave: false });

    const leadData = lead.toObject();
    const odooRes = await createLead({
      ...leadData,
      requirementId,
      websiteStudentId,
      userType: "parent",
    });

    const odooLeadId = odooRes && typeof odooRes === "object" ? odooRes.id : odooRes;

    lead.odooLeadId = odooLeadId || lead.odooLeadId || null;
    lead.odooSyncStatus = odooLeadId ? "synced" : "failed";
    lead.odooSyncError = odooLeadId ? "" : "Odoo returned no lead ID";
    lead.odooLastSyncAt = new Date();
    await lead.save({ validateBeforeSave: false });

    res.json({
      success: !!odooLeadId,
      odooLeadId,
      requirementId: lead.requirementId,
      websiteStudentId: lead.websiteStudentId,
      odooSyncStatus: lead.odooSyncStatus,
    });
  } catch (err) {
    const cleanError = err.message.replace(/Bearer\s+[A-Za-z0-9_\-\.]+/gi, "Bearer [MASKED]");
    console.error(`[Odoo Retry Sync Error for ${req.params.id}]:`, cleanError);
    await ParentEnquiry.findByIdAndUpdate(req.params.id, {
      odooSyncStatus: "failed",
      odooSyncError: cleanError,
      odooLastSyncAt: new Date(),
    }).catch(() => {});

    res.status(500).json({ success: false, message: cleanError });
  }
});

// =============================================================
// CONFIRM parent enquiry from link
// GET /api/parent-enquiries/confirm?lead=ODOO_LEAD_ID
// =============================================================
router.get("/confirm", async (req, res) => {
  try {
    const leadId = req.query.lead;
    if (!leadId) return res.status(400).send("Lead ID is required");

    await updateLead(leadId, { x_studio_response_status: "Yes" });
    res.send("Thank you! Your interest is confirmed.");
  } catch (err) {
    console.error("Confirm parent lead error:", err.message);
    res.send("Something went wrong");
  }
});

// =============================================================
// DELETE parent enquiry
// DELETE /api/parent-enquiries/:id
// =============================================================
// Archives rather than erases: the enquiry leaves every list but can be restored
router.delete("/:id", verifyToken(["admin"]), async (req, res) => {
  try {
    const enquiry = await ParentEnquiry.findById(req.params.id);
    if (!enquiry) return res.status(404).json({ message: "Enquiry not found" });

    enquiry.archived = true;
    enquiry.archivedAt = new Date();
    enquiry.archivedBy = req.user?.email || "admin";
    await enquiry.save({ validateBeforeSave: false });
    console.log(`[ParentEnquiry] ${enquiry.requirementId} archived by ${enquiry.archivedBy}`);
    res.json({ message: "Enquiry archived", enquiry });
  } catch (error) {
    console.error("Parent enquiry delete error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// POST broadcast to selected tutors via WhatsApp
// POST /api/parent-enquiries/:id/broadcast
//
// Body: { tutorIds: [...], adminName?: string, adminEmail?: string }
//
// Privacy: NEVER sends parent name, phone, email, exact address, map link.
// Deduplication: skips if (requirementId, tutorId) pair already exists.
// Never broadcasts to Blocked tutors.
// =============================================================
router.post("/:id/broadcast", verifyToken(["admin"]), async (req, res) => {
  try {
    const leadId = req.params.id;
    const { tutorIds, adminName = "", adminEmail = "", templateId = null, resend = false } = req.body;

    if (!Array.isArray(tutorIds) || tutorIds.length === 0) {
      return res.status(400).json({ message: "At least one tutor must be selected." });
    }

    const lead = await ParentEnquiry.findById(leadId);
    if (!lead) return res.status(404).json({ message: "Lead not found." });

    const firstWard = lead.wards?.[0] || {};
    const reqId = lead.requirementId || "REQ-XXXXX";

    const results = [];

    for (const tId of tutorIds) {
      const tutor = await Tutor.findById(tId);
      if (!tutor) {
        results.push({ tutorId: tId, status: "Failed", failureReason: "Tutor not found" });
        continue;
      }

      // One requirement, one invitation per tutor. The matching workflow
      // runs on a timer, so without this a tutor could be asked about the
      // same tuition again and again. Pass resend: true to override.
      if (!resend) {
        const priorInvite = await BroadcastLog.findOne({
          requirementId: reqId,
          tutorId: tutor._id,
          broadcastType: "requirement",
        }).select("_id").lean();
        if (priorInvite) {
          results.push({
            tutorId: tId,
            tutorName: tutor.name,
            status: "Suppressed",
            failureReason: "Already invited for this requirement",
          });
          continue;
        }
      }

      // Never broadcast to blocked tutors
      if (tutor.availabilityStatus === "Blocked") {
        results.push({
          tutorId: tId,
          tutorName: tutor.name,
          status: "Suppressed",
          failureReason: "Tutor is Blocked",
        });
        continue;
      }

      const isApproved = tutor.status === "approved";
      const isOnboarded = tutor.onboardingCompleted === true;
      // Most approved tutors were never marked onboarded, so by default they
      // are treated as new sign-ups and get an onboarding message rather than
      // the requirement. Setting REQUIREMENT_IGNORES_ONBOARDING=true sends the
      // requirement to every approved tutor instead. Off by default: turning it
      // on changes who hears about tuitions, so it is a deliberate choice.
      const isNewTutorWorkflow = requirementIgnoresOnboarding()
        ? !isApproved
        : !(isApproved && isOnboarded);

      if (isNewTutorWorkflow) {
        // Workflow 1: Send Tutor Agreement/Onboarding (once only)
        if (tutor.onboardingMessageSentAt) {
          results.push({
            tutorId: tId,
            tutorName: tutor.name,
            status: "Suppressed",
            failureReason: "Onboarding message already sent",
          });
          continue;
        }

        const messageBody = buildOnboardingMessage(tutor.name);

        const log = new BroadcastLog({
          tutorId: tutor._id,
          tutorName: tutor.name,
          tutorPhone: tutor.whatsapp || tutor.phone || "",
          tutorCode: tutor.tutorCode || "",
          requirementId: reqId,
          leadId: lead._id,
          type: "whatsapp",
          message: messageBody,
          status: "Sending",
          adminName,
          adminEmail,
          broadcastType: "onboarding",
        });
        await log.save();

        const whatsappNumber = tutor.whatsapp || tutor.phone || "";
        if (!whatsappNumber) {
          await BroadcastLog.findByIdAndUpdate(log._id, {
            status: "Failed",
            failureReason: "No WhatsApp number available",
          });
          results.push({
            tutorId: tId,
            tutorName: tutor.name,
            logId: log._id,
            status: "Failed",
            failureReason: "No WhatsApp number available",
            workflow: "onboarding",
          });
          continue;
        }

        // Retrieve the document_link from Odoo sign.request.item for this tutor's email or phone number
        let tutorSignLink = "";
        let tutorSignRequestId = null;
        try {
          const uid = await getOdooUid();
          const searchDomains = [];
          if (tutor.email) {
            searchDomains.push([["signer_email", "=", tutor.email.trim()]]);
          }
          if (tutor.whatsapp || tutor.phone) {
            const cleanPhone = String(tutor.whatsapp || tutor.phone).replace(/\D/g, "").slice(-10);
            if (cleanPhone) {
              searchDomains.push([["sms_number", "like", cleanPhone]]);
            }
          }

          for (const domain of searchDomains) {
            const signItems = await callOdooMethod(
              uid,
              "sign.request.item",
              "search_read",
              [domain],
              { fields: ["id", "sign_request_id", "document_link", "state"], limit: 1, order: "id desc" }
            );
            if (signItems && signItems.length > 0 && signItems[0].document_link) {
              tutorSignLink = signItems[0].document_link;
              tutorSignRequestId = signItems[0].sign_request_id?.[0] || null;
              console.log(`[Odoo Sign] Found sign link for tutor ${tutor.name}: ${tutorSignLink}, sign.request ID: ${tutorSignRequestId}`);
              break;
            }
          }
        } catch (signErr) {
          console.error(`[Odoo Sign] Error fetching sign request: ${signErr.message}`);
        }

        // Fallback if no specific link is found, to prevent WhatsApp parameter validation errors
        if (!tutorSignLink) {
          console.warn(`[Odoo Sign] Fallback to general sign dashboard for tutor ${tutor.name}`);
          const odooBaseUrl = (process.env.ODOO_URL || "https://odoo.saraswatitutorial.com").replace(/\/+$/, "");
          tutorSignLink = `${odooBaseUrl}/sign`;
        }

        const sendResult = await sendWhatsAppToTutor({
          phoneNumber: whatsappNumber,
          messageBody,
          templateName: process.env.WHATSAPP_ONBOARDING_TEMPLATE_NAME || "tutor_agreement4",
          templateLang: "en",
          templateVars: {
            tutor_name: tutor.name || "Tutor", // {{1}} of tutor_agreement4
            button_dynamic_url_1: tutorSignLink,
          },
          resId: tutorSignRequestId, // Pass the sign.request record ID for correct model context
        });

        await BroadcastLog.findByIdAndUpdate(log._id, {
          status: sendResult.success ? "Sent" : "Failed",
          failureReason: sendResult.failureReason || "",
          retryCount: sendResult.retryCount || 0,
          whatsappMessageId: sendResult.messageId || "",
          usedTemplate: sendResult.usedTemplate || false,
          templateName: sendResult.usedTemplate ? (process.env.WHATSAPP_ONBOARDING_TEMPLATE_NAME || "tutor_agreement4") : "",
        });

        if (sendResult.success) {
          tutor.onboardingMessageSentAt = new Date();
          await tutor.save();
        }

        results.push({
          tutorId: tId,
          tutorName: tutor.name,
          logId: log._id,
          status: sendResult.success ? "Sent" : "Failed",
          failureReason: sendResult.failureReason || "",
          usedTemplate: sendResult.usedTemplate,
          messageId: sendResult.messageId,
          workflow: "onboarding",
        });

      } else {
        // Existing Approved + Onboarded Tutor (Tuition Requirement Notification)
        // Send alert every time admin clicks (removed deduplication check)

        const distanceTier = req.body.distanceTiers?.[tId] || null;
        const distanceKm = req.body.distancesKm?.[tId] || null;
        const matchPercentage = req.body.matchPercentages?.[tId] || null;

        const messageBody = buildBroadcastMessage(tutor.name, lead, firstWard, distanceTier);

        const log = new BroadcastLog({
          tutorId: tutor._id,
          tutorName: tutor.name,
          tutorPhone: tutor.whatsapp || tutor.phone || "",
          tutorCode: tutor.tutorCode || "",
          requirementId: reqId,
          leadId: lead._id,
          type: "whatsapp",
          message: messageBody,
          status: "Sending",
          adminName,
          adminEmail,
          distanceKm,
          matchPercentage,
          broadcastType: "requirement",
        });
        await log.save();

        const whatsappNumber = tutor.whatsapp || tutor.phone || "";
        if (!whatsappNumber) {
          await BroadcastLog.findByIdAndUpdate(log._id, {
            status: "Failed",
            failureReason: "No WhatsApp number available",
          });
          results.push({
            tutorId: tId,
            tutorName: tutor.name,
            logId: log._id,
            status: "Failed",
            failureReason: "No WhatsApp number available",
            workflow: "requirement",
          });
          continue;
        }

        // An admin-selected template ID is sent with v3's variable order, as
        // before. Otherwise v4 once approved, v3 until then.
        const chosen = templateId ? null : await chooseRequirementTemplate();
        const templateName = templateId ? String(templateId) : chosen.templateName;
        const buildVars = templateId ? buildRequirementTemplateVarsV3 : chosen.buildVars;

        const sendResult = await sendWhatsAppToTutor({
          phoneNumber: whatsappNumber,
          messageBody,
          templateName,
          templateLang: "en",
          templateVars: buildVars(tutor.name, lead, firstWard),
          ...(templateId ? { templateId: Number(templateId) } : {}),
          // Always the invite template with its buttons — never the plain-text
          // version, even to a tutor who messaged us in the last 24 hours.
          forceTemplate: true,
        });

        await BroadcastLog.findByIdAndUpdate(log._id, {
          status: sendResult.success ? "Sent" : "Failed",
          failureReason: sendResult.failureReason || "",
          retryCount: sendResult.retryCount || 0,
          whatsappMessageId: sendResult.messageId || "",
          usedTemplate: sendResult.usedTemplate || false,
          templateName: sendResult.usedTemplate ? templateName : "",
        });

        results.push({
          tutorId: tId,
          tutorName: tutor.name,
          logId: log._id,
          status: sendResult.success ? "Sent" : "Failed",
          failureReason: sendResult.failureReason || "",
          usedTemplate: sendResult.usedTemplate,
          messageId: sendResult.messageId,
          workflow: "requirement",
        });
      }
    }

    const sentCount = results.filter(r => r.status === "Sent").length;
    const failedCount = results.filter(r => r.status === "Failed").length;
    const suppressedCount = results.filter(r => r.status === "Suppressed").length;

    res.json({
      message: `Broadcast complete. Sent: ${sentCount}, Failed: ${failedCount}, Suppressed: ${suppressedCount}`,
      results,
    });
  } catch (error) {
    console.error("Tutor broadcast error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// POST assign tutor to parent lead + auto-send parent details
// POST /api/parent-enquiries/:id/assign-tutor
// =============================================================
router.post("/:id/assign-tutor", verifyToken(["admin"]), async (req, res) => {
  try {
    const leadId = req.params.id;
    const { tutorId, demoDate, demoTime } = req.body;

    const lead = await ParentEnquiry.findById(leadId);
    if (!lead) return res.status(404).json({ message: "Lead not found." });

    const tutor = await Tutor.findById(tutorId);
    if (!tutor) return res.status(404).json({ message: "Tutor not found." });

    // Pressing Assign again for the same tutor must not message them again.
    const alreadyAssignedHere = String(lead.assignedTutorId || "") === String(tutor._id);

    // Update MongoDB lead
    lead.assignedTutor = tutor.name;
    lead.assignedTutorId = tutor._id;
    // A student already taking classes stays enrolled when the tutor changes
    const staysEnrolled = lead.status === "Enrolled";
    if (!staysEnrolled) lead.status = "Demo Scheduled";
    if (demoDate) lead.demoDate = demoDate;
    if (demoTime) lead.demoTime = demoTime;
    await lead.save({ validateBeforeSave: false });

    // Update broadcast log response status to "Assigned"
    await BroadcastLog.updateMany(
      { leadId: lead._id, tutorId: tutor._id },
      { $set: { responseStatus: "Assigned" } }
    );

    // Update Odoo CRM lead
    if (lead.odooLeadId) {
      try {
        await updateLeadAssignment(lead.odooLeadId, {
          tutorName: tutor.name,
          tutorCode: tutor.tutorCode || "",
          tutorPhone: tutor.whatsapp || tutor.phone || "",
          demoDate,
          demoTime,
          keepStatus: staysEnrolled,
        });
      } catch (err) {
        console.error("Odoo update lead assignment error:", err.message);
      }
    }

    // Sync tutor statistics to Odoo Master Tutors
    if (tutor.odooLeadId) {
      try {
        const stats = await computeTutorStats(tutor);
        await syncTutorStats(tutor.odooLeadId, {
          assignmentsCompleted: stats.totalAssignments,
          assignmentsActive: stats.activeTuitionCount,
          demoTaken: stats.demoScheduled,
          demoCancelled: stats.demoCancelled,
          successfulEnrollments: stats.successfullyEnrolled,
          successRate: stats.successPercentage,
        });
      } catch (err) {
        console.error("Odoo sync tutor stats error:", err.message);
      }
    }

    // A tutor is told they were picked only when the PARENT picks them from
    // the top 3 (select-tutor). Assigning from the dashboard records the
    // assignment and messages nobody: on 4 Nov 2026 three presses of Assign,
    // with no demo date, sent a tutor three "demo" messages carrying the
    // template's sample date. ASSIGN_TUTOR_SENDS_WHATSAPP=true restores the
    // old message, and even then only with a real demo date and only once.
    const firstWard = lead.wards?.[0] || {};
    const whatsappNumber = tutor.whatsapp || tutor.phone || "";
    let parentDetailsSent = false;
    let parentDetailsError = "";
    const sendingEnabled = String(process.env.ASSIGN_TUTOR_SENDS_WHATSAPP || "").toLowerCase() === "true";

    if (!sendingEnabled) {
      parentDetailsError = "Not sent: the tutor is messaged only when the parent selects them from the top 3";
    } else if (!demoDate || !demoTime) {
      parentDetailsError = "Not sent: a demo date and time are needed before the tutor is told";
    } else if (alreadyAssignedHere) {
      parentDetailsError = "Not sent: this tutor was already assigned to this enquiry";
    } else if (whatsappNumber) {
      try {
        const assignmentMsg = buildAssignmentMessage(tutor.name, lead, firstWard, demoDate, demoTime);
        // Inside the 24h window the full message above is sent as-is. Outside it,
        // Odoo requires an approved template, and without naming one here it falls
        // back to the broadcast template — whose variables are fee/grade/schedule,
        // not an assignment. Name the assignment template instead.
        const assignmentTemplate =
          process.env.WHATSAPP_ASSIGNMENT_TEMPLATE_NAME || "Demo Assigned To Tutor";
        const assignmentSubjects = Array.isArray(firstWard.subjectsNeeded)
          ? firstWard.subjectsNeeded.join(", ")
          : (firstWard.subjectsNeeded || "");
        const sendResult = await sendWhatsAppToTutor({
          phoneNumber: whatsappNumber,
          messageBody: assignmentMsg,
          templateName: assignmentTemplate,
          // Values map to free_text_1..5, i.e. {{1}}..{{5}}, in this order.
          templateVars: {
            tutor_name: tutor.name || "",
            grade: firstWard.classGrade ? `Grade ${firstWard.classGrade}` : "",
            subjects: assignmentSubjects,
            location: [lead.area, lead.city].filter(Boolean).join(", "),
            demo_slot: [demoDate, demoTime].filter(Boolean).join(" at "),
          },
        });
        parentDetailsSent = sendResult.success;
        parentDetailsError = sendResult.failureReason || "";
      } catch (err) {
        console.error("Error sending assignment WhatsApp message:", err.message);
        parentDetailsError = err.message;
      }
    } else {
      parentDetailsError = "No WhatsApp number available for tutor";
    }

    res.json({
      message: "Tutor assigned successfully",
      lead,
      parentDetailsSent,
      parentDetailsError,
      whatsappEnabled: sendingEnabled,
    });
  } catch (error) {
    console.error("Assign tutor error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// POST send the "demo assigned" WhatsApp templates, by hand
// POST /api/parent-enquiries/:id/send-demo-assigned
//
// Pressed by an admin in the main admin panel: Search Tutor → Assign Demo.
// Assigning (above) messages nobody; this is the deliberate, separate send.
// Body: { tutorId, demoDate, demoTime, toTutor = true, toParent = true, dryRun? }
// The tutor must already be the one assigned to this enquiry, and a real demo
// date and time are required, so nobody is told of a demo that isn't fixed.
// =============================================================
router.post("/:id/send-demo-assigned", verifyToken(["admin"]), async (req, res) => {
  try {
    const { tutorId, toTutor = true, toParent = true, dryRun = false } = req.body || {};
    if (!tutorId) return res.status(400).json({ message: "tutorId is required." });
    if (!toTutor && !toParent) {
      return res.status(400).json({ message: "Choose the tutor, the parent, or both." });
    }

    const lead = await ParentEnquiry.findById(req.params.id);
    if (!lead) return res.status(404).json({ message: "Lead not found." });

    const tutor = await Tutor.findById(tutorId);
    if (!tutor) return res.status(404).json({ message: "Tutor not found." });

    if (String(lead.assignedTutorId || "") !== String(tutor._id)) {
      return res.status(409).json({
        message: `Assign ${tutor.name} to this enquiry first; it is with ${lead.assignedTutor || "no tutor"}.`,
      });
    }

    const demoDate = String(req.body?.demoDate || lead.demoDate || "").trim();
    const demoTime = String(req.body?.demoTime || lead.demoTime || "").trim();
    if (!demoDate || !demoTime) {
      return res.status(400).json({ message: "Pick the demo date and time before sending." });
    }

    const notices = buildDemoNotices(lead, tutor, demoDate, demoTime);
    const tutorPhone = tutor.whatsapp || tutor.phone || "";
    const parentPhone = whatsappNumberOf(lead);

    const plan = [];
    if (toTutor) plan.push({ who: "tutor", phoneNumber: tutorPhone, ...notices.tutor });
    if (toParent) plan.push({ who: "parent", phoneNumber: parentPhone, ...notices.parent });

    if (dryRun) {
      return res.json({ message: "Dry run - nothing was sent", dryRun: true, slot: notices.slot, plan });
    }

    const results = {};

    // The parent first gets the assigned tutor's profile card (photo header,
    // the tutor's details), then the demo date and time.
    if (toParent && parentPhone) {
      try {
        const card = await sendTutorCards(lead, [{ ...tutor.toObject(), distanceKm: null }]);
        const r = card.results?.[0];
        results.profileCard = {
          sent: !!r?.sent,
          templateName: card.templateName,
          failureReason: r?.sent ? "" : (r?.failureReason || "not sent"),
        };
      } catch (err) {
        results.profileCard = { sent: false, failureReason: err.message };
      }
    }

    for (const p of plan) {
      if (!p.phoneNumber) {
        results[p.who] = { sent: false, failureReason: `No WhatsApp number for the ${p.who}` };
        continue;
      }
      const r = await sendWhatsAppToTutor({
        phoneNumber: p.phoneNumber,
        messageBody: p.messageBody,
        templateName: p.templateName,
        templateVars: p.templateVars,
        forceTemplate: true, // always the approved template, as the admin chose
      });
      results[p.who] = {
        sent: r.success,
        templateName: p.templateName,
        failureReason: r.success ? "" : (r.failureReason === "Template Deleted or Inactive"
          ? `The "${p.templateName}" template isn't approved in Odoo.`
          : (r.failureReason || "unknown reason")),
      };
    }

    const now = new Date();
    const by = req.user?.email || "";
    if (results.tutor?.sent) lead.demoNoticeTutorSentAt = now;
    if (results.parent?.sent) lead.demoNoticeParentSentAt = now;
    if (results.tutor?.sent || results.parent?.sent) {
      lead.demoNoticeSentBy = by;
      await lead.save({ validateBeforeSave: false });

      if (lead.odooLeadId) {
        const who = [results.tutor?.sent && "tutor", results.parent?.sent && "parent"].filter(Boolean).join(" and ");
        addOdooChatterMessage(
          lead.odooLeadId,
          `Demo assigned message sent to the ${who} on WhatsApp (${tutor.name}, ${notices.slot})${by ? ` by ${by}` : ""}.`,
        ).catch((err) => console.error(`[Demo Notice] Odoo note failed for ${lead.requirementId}:`, err.message));
      }
    }

    const anyFailed = Object.values(results).some((r) => !r.sent);
    res.status(anyFailed && !Object.values(results).some((r) => r.sent) ? 502 : 200).json({
      message: anyFailed ? "Some messages were not sent" : "Demo assigned messages sent",
      slot: notices.slot,
      results,
      demoNoticeTutorSentAt: lead.demoNoticeTutorSentAt,
      demoNoticeParentSentAt: lead.demoNoticeParentSentAt,
    });
  } catch (error) {
    console.error("Send demo assigned error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// POST send the parent the Tutor Feedback template about the tutor who went
// for the demo, by hand from the admin panel ("Send feedback form" on the enquiry, or Search Tutor → Send Feedback Form).
// POST /api/parent-enquiries/:id/send-feedback
//
// Body: { tutorId?, tutorName, dryRun = true, resend = false }
// The admin writes the tutor's name; tutorId is sent when it matches a
// registered tutor. Same template, link and rules as Panel 2 step 7
// (utils/tutorFeedback.js): dryRun shows what would go, a link already sent
// needs resend, and a parent who has answered is never asked again.
// =============================================================
router.post("/:id/send-feedback", verifyToken(["admin"]), async (req, res) => {
  try {
    const { tutorId = null, tutorName = "", dryRun = true, resend = false } = req.body || {};
    if (!tutorId && !String(tutorName).trim()) {
      return res.status(400).json({ message: "Write the name of the tutor who went for the demo." });
    }
    const lead = await ParentEnquiry.findById(req.params.id);
    if (!lead) return res.status(404).json({ message: "Lead not found." });

    const result = await sendFeedbackLink(lead, { dryRun, resend, tutorId, tutorName });
    if (result.blocked) return res.status(409).json({ ...result, message: result.reason });
    if (!dryRun && !result.sent && result.willSend !== false) {
      return res.status(502).json({ ...result, message: `Feedback template not sent: ${result.failureReason || "unknown reason"}` });
    }
    res.json({ ...result, message: result.sent ? "Feedback template sent to the parent" : (result.reason || "Not sent") });
  } catch (error) {
    console.error("Send feedback error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// POST remove the assigned tutor from a student (messages nobody)
// POST /api/parent-enquiries/:id/unassign-tutor
// =============================================================

// These stages describe a demo with the tutor being removed. Any other status
// (Enrolled, Won, Lost, ...) is the admin's to change and stays as it is.
const STAGES_THAT_NEED_THE_TUTOR = ["Demo Scheduled", "Feedback Pending"];

// Updates Odoo in the background, like saving an edit. A failure shows on the lead in the dashboard.
function syncUnassignToOdoo(lead, { statusChanged, tutor }) {
  setImmediate(async () => {
    const problems = [];

    if (lead.odooLeadId) {
      try {
        // The fields updateLeadAssignment fills in. It only writes non-empty values, so it can't clear them.
        const uid = await getOdooUid();
        await callOdooMethod(uid, "crm.lead", "write", [
          [parseInt(lead.odooLeadId, 10)],
          {
            x_studio_assigned_tutor: false,
            x_studio_tutor_code: false,
            x_studio_assigned_tutor_phone: false,
            x_studio_demo_date: false,
            x_studio_demo_time: false,
          },
        ]);
      } catch (err) {
        problems.push(`couldn't clear the tutor: ${err.message}`);
      }

      if (statusChanged) {
        try {
          await updateLead(lead.odooLeadId, { status: lead.status });
        } catch (err) {
          problems.push(`couldn't update the status: ${err.message}`);
        }
      }

      await ParentEnquiry.findByIdAndUpdate(lead._id, {
        odooSyncStatus: problems.length ? "failed" : "synced",
        odooSyncError: problems.length ? `Tutor removed here, but Odoo ${problems.join("; ")}` : "",
        odooLastSyncAt: new Date(),
      }).catch((err) => {
        console.error(`[Unassign Tutor] Could not record the Odoo result for ${lead.requirementId}:`, err.message);
      });
    }

    if (tutor?.odooLeadId) {
      try {
        const stats = await computeTutorStats(tutor);
        await syncTutorStats(tutor.odooLeadId, {
          assignmentsCompleted: stats.totalAssignments,
          assignmentsActive: stats.activeTuitionCount,
          demoTaken: stats.demoScheduled,
          demoCancelled: stats.demoCancelled,
          successfulEnrollments: stats.successfullyEnrolled,
          successRate: stats.successPercentage,
        });
      } catch (err) {
        console.error("[Unassign Tutor] Odoo sync tutor stats error:", err.message);
      }
    }
  });
}

router.post("/:id/unassign-tutor", verifyToken(["admin"]), async (req, res) => {
  try {
    const lead = await ParentEnquiry.findById(req.params.id);
    if (!lead) return res.status(404).json({ message: "Lead not found." });

    const tutorId = lead.assignedTutorId;
    const tutorName = lead.assignedTutor || "";
    if (!tutorId && !tutorName) {
      return res.status(400).json({ message: "This student has no tutor assigned." });
    }

    const statusChanged = STAGES_THAT_NEED_THE_TUTOR.includes(lead.status);

    lead.assignedTutor = "";
    lead.assignedTutorId = null;
    lead.demoDate = "";
    lead.demoTime = "";
    if (statusChanged) lead.status = "New Lead";
    lead.tutorUnassignedAt = new Date();
    lead.tutorUnassignedFrom = tutorName;
    lead.tutorUnassignedBy = req.user?.email || "";
    if (lead.odooLeadId) lead.odooSyncStatus = "pending";
    await lead.save({ validateBeforeSave: false });

    let tutor = null;
    if (tutorId) {
      // The removal is already saved, so these are logged rather than reported as a failure
      try {
        // Their earlier reply isn't known any more; "Assigned" must not stay on the log
        await BroadcastLog.updateMany(
          { leadId: lead._id, tutorId, responseStatus: "Assigned" },
          { $set: { responseStatus: "No Response" } }
        );
        tutor = await Tutor.findById(tutorId);
      } catch (err) {
        console.error(`[Unassign Tutor] Follow-up failed for ${lead.requirementId}:`, err.message);
      }
    }

    syncUnassignToOdoo(lead, { statusChanged, tutor });

    res.json({ message: "Tutor unassigned", lead, tutorName });
  } catch (error) {
    console.error("Unassign tutor error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// POST send the parent the Terms & Conditions template (with its PDF)
// POST /api/parent-enquiries/:id/send-terms
//
// Pressed by an admin on the main dashboard, on any lead, whenever they choose. Goes
// through Odoo as the approved WhatsApp template, so it reaches the parent
// even outside WhatsApp's 24-hour window. Body: { dryRun? }
// =============================================================
router.post("/:id/send-terms", verifyToken(["admin"]), async (req, res) => {
  try {
    const { dryRun = false } = req.body || {};
    const lead = await ParentEnquiry.findById(req.params.id);
    if (!lead) return res.status(404).json({ message: "Lead not found." });

    const phoneNumber = whatsappNumberOf(lead);
    if (!phoneNumber) {
      return res.status(400).json({ message: "This parent has no phone number." });
    }

    const templateName = termsTemplateName();
    if (dryRun) {
      return res.json({ message: "Dry run - nothing was sent", sent: false, dryRun: true, phoneNumber, templateName });
    }

    const result = await sendWhatsAppToTutor({
      phoneNumber,
      messageBody: "",
      templateName,
      templateVars: {},
      forceTemplate: true, // always the template: the PDF is its header
    });

    if (!result.success) {
      const notApproved = result.failureReason === "Template Deleted or Inactive";
      const message = notApproved
        ? `The "${templateName}" template isn't approved in Odoo yet. In Odoo, open the template, press Submit for Approval, and wait for Meta to approve it.`
        : `WhatsApp didn't send: ${result.failureReason || "unknown reason"}.`;
      console.error(`[Send Terms] ${lead.requirementId || lead._id}: ${result.failureReason}`);
      return res.status(502).json({ message, sent: false, failureReason: result.failureReason || "" });
    }

    lead.termsSentAt = new Date();
    lead.termsSentBy = req.user?.email || "";
    await lead.save({ validateBeforeSave: false });

    if (lead.odooLeadId) {
      addOdooChatterMessage(
        lead.odooLeadId,
        `Terms & Conditions sent to the parent on WhatsApp${lead.termsSentBy ? ` by ${lead.termsSentBy}` : ""}.`,
      ).catch((err) => console.error(`[Send Terms] Odoo note failed for ${lead.requirementId}:`, err.message));
    }

    res.json({
      message: "Terms & Conditions sent to the parent",
      sent: true,
      templateName,
      termsSentAt: lead.termsSentAt,
      termsSentBy: lead.termsSentBy,
    });
  } catch (error) {
    console.error("Send terms error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// POST send the shortlisted tutors to the parent to choose from
// POST /api/parent-enquiries/:id/send-tutor-options
//
// Body: { tutors: [{ name, experience, distanceKm }], dryRun? }
// Up to three are offered; the parent replies 1, 2 or 3.
//
// Pass dryRun: true to see exactly what would be sent without sending it.
// =============================================================
router.post("/:id/send-tutor-options", verifyToken(["admin"]), async (req, res) => {
  try {
    const { tutors = [], dryRun = false, force = false } = req.body;

    const lead = await ParentEnquiry.findById(req.params.id);
    if (!lead) return res.status(404).json({ message: "Lead not found." });

    if (!Array.isArray(tutors) || tutors.length === 0) {
      return res.status(400).json({ message: "tutors is required (one to three options)." });
    }

    const phoneNumber = whatsappNumberOf(lead);
    if (!phoneNumber) {
      return res.status(400).json({ message: "No phone number on this lead." });
    }

    // Tutors get a window to answer before the parent hears anything, so the
    // parent is offered the best tutors rather than the quickest. A caller
    // that fires early is refused; the scheduler sends it when the window
    // closes. force: true is the deliberate override for a manual send.
    if (!force && !dryRun) {
      const firstInvite = await BroadcastLog.findOne(
        { requirementId: lead.requirementId, broadcastType: "requirement" },
        { time: 1 },
      ).sort({ time: 1 }).lean();

      if (firstInvite?.time) {
        const hoursWaited = (Date.now() - new Date(firstInvite.time).getTime()) / 3600000;
        if (hoursWaited < WAIT_HOURS) {
          return res.status(409).json({
            message: `Tutors have had ${hoursWaited.toFixed(1)} of their ${WAIT_HOURS} hours ` +
              "to answer. This sends on its own once the window closes; pass force: true to go now.",
            hoursWaited: Number(hoursWaited.toFixed(2)),
            waitHours: WAIT_HOURS,
          });
        }
      }
    }

    // The wording, the variables and the dash in unused option slots all
    // live in one builder, shared with the scheduler that sends this when
    // the tutors' answering window closes.
    const { offered, templateName, templateVars, messageBody } =
      buildTutorOptions(lead, tutors);

    if (dryRun) {
      return res.json({
        message: "Dry run - nothing was sent",
        sent: false,
        dryRun: true,
        phoneNumber,
        templateName,
        templateVars,
        messageBody,
        offeredCount: offered.length,
      });
    }

    const sendResult = await sendTutorOptions(lead, tutors);

    res.json({
      message: sendResult.sent ? "Tutor options sent to parent" : "Send failed",
      sent: sendResult.sent,
      dryRun: false,
      failureReason: sendResult.failureReason || "",
      usedTemplate: sendResult.usedTemplate,
      templateName,
      offeredCount: offered.length,
    });
  } catch (error) {
    console.error("Send tutor options error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// POST send the top three tutors to the parent as one card each,
// so every card can carry that tutor's own profile picture.
// POST /api/parent-enquiries/:id/send-tutor-cards
// =============================================================
router.post("/:id/send-tutor-cards", verifyToken(["admin"]), async (req, res) => {
  try {
    const { tutors = [], dryRun = false } = req.body;

    const lead = await ParentEnquiry.findById(req.params.id);
    if (!lead) return res.status(404).json({ message: "Lead not found." });

    if (!Array.isArray(tutors) || tutors.length === 0) {
      return res.status(400).json({ message: "tutors is required (one to three options)." });
    }

    const phoneNumber = whatsappNumberOf(lead);
    if (!phoneNumber) {
      return res.status(400).json({ message: "No phone number on this lead." });
    }

    // Same template, photo and wording as the automatic send
    // (tutorOptionsMessage.js). The caller may pass a bare name and code; the
    // rest comes from the tutor's own record.
    // The Tutor Profile Card once Meta approves it, Tutor Option Card2 until then.
    const templateName = await chooseCardTemplate();

    if (dryRun) {
      return res.json({
        message: "Dry run - nothing was sent",
        sent: false,
        dryRun: true,
        phoneNumber,
        templateName,
        cards: await prepareTutorCards(tutors, { templateName }),
      });
    }

    const { results } = await sendTutorCards(lead, tutors, { templateName });
    const sentCount = results.filter((r) => r.sent).length;
    res.json({
      message: `${sentCount} of ${results.length} tutor card(s) sent to the parent`,
      sent: sentCount > 0,
      dryRun: false,
      templateName,
      phoneNumber,
      results,
    });
  } catch (error) {
    console.error("Send tutor cards error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// POST record the parent's choice and tell that tutor they were picked.
// The flow ends here on purpose: no demo date, no demo time, no further
// message. Scheduling the demo is done by hand afterwards.
// POST /api/parent-enquiries/:id/select-tutor
// =============================================================
router.post("/:id/select-tutor", verifyToken(["admin"]), async (req, res) => {
  try {
    const { tutorId, dryRun = false, force = false } = req.body;
    if (!tutorId) return res.status(400).json({ message: "tutorId is required." });

    const lead = await ParentEnquiry.findById(req.params.id);
    if (!lead) return res.status(404).json({ message: "Lead not found." });

    const tutor = await Tutor.findById(tutorId);
    if (!tutor) return res.status(404).json({ message: "Tutor not found." });

    // A parent tapping two buttons must not quietly reassign the lead.
    const already = lead.assignedTutorId ? String(lead.assignedTutorId) : "";
    if (already && already !== String(tutor._id) && !force) {
      return res.status(409).json({
        message: `This lead is already with ${lead.assignedTutor || "another tutor"}. Send force: true to change it.`,
        assignedTutor: lead.assignedTutor || "",
        assignedTutorId: already,
      });
    }

    // The same tutor chosen again means the parent tapped twice. They have
    // already been told, so say so rather than telling them a second time.
    if (already && already === String(tutor._id) && !force) {
      return res.json({
        message: `${tutor.name} was already told they were selected.`,
        sent: false,
        recorded: true,
        alreadyNotified: true,
        tutorName: tutor.name,
      });
    }

    const firstWard = lead.wards?.[0] || {};
    const subjects = Array.isArray(firstWard.subjectsNeeded)
      ? firstWard.subjectsNeeded.join(", ")
      : (firstWard.subjectsNeeded || "");
    const whatsappNumber = tutor.whatsapp || tutor.phone || "";
    // Odoo template: Template Name "demo_confirmation_tutor" (display Name
    // "Demo Confirmation Tutor"; matched by either). Five variables, 4 Nov 2026:
    //   Hello *{{1}}'s - Demo Selection Update!*
    //   The parent *(ID - {{2}})* has selected your profile ...
    //   Grade: {{3}} / Subject(s): {{4}} / Location: {{5}}
    const templateName =
      process.env.WHATSAPP_SELECTION_TEMPLATE_NAME || "demo_confirmation_tutor";

    // Values map to free_text_1..5, i.e. {{1}}..{{5}}, in this order.
    const templateVars = {
      tutor_name: tutor.name || "",
      requirement_id: lead.requirementId || "",
      grade: firstWard.classGrade ? `Grade ${firstWard.classGrade}` : "",
      subjects,
      location: [lead.area, lead.city].filter(Boolean).join(", "),
    };

    // Sent instead of the template inside WhatsApp's 24-hour window; worded
    // like the template.
    const messageBody =
      `Hello *${templateVars.tutor_name}'s - Demo Selection Update!*\n\n` +
      `The parent *(ID - ${templateVars.requirement_id})* has selected your profile ` +
      `for the following tuition requirement.\n\n` +
      `Grade: ${templateVars.grade}\nSubject(s): ${subjects}\n` +
      `Location: ${templateVars.location}\n\n` +
      `Your selection is confirmed at the shortlisting stage.\n\n` +
      `*Our coordination team will contact you to confirm the demo schedule.*`;

    if (dryRun) {
      return res.json({
        message: "Dry run - nothing was sent and nothing was saved",
        sent: false,
        dryRun: true,
        tutorName: tutor.name,
        phoneNumber: whatsappNumber,
        templateName,
        templateVars,
        messageBody,
        alreadyAssignedTo: already || null,
      });
    }

    // Record the choice. The lead's status is deliberately left alone: no demo
    // has been scheduled yet, so calling it "Demo Scheduled" would be untrue.
    lead.assignedTutor = tutor.name;
    lead.assignedTutorId = tutor._id;
    await lead.save({ validateBeforeSave: false });

    await BroadcastLog.updateMany(
      { leadId: lead._id, tutorId: tutor._id },
      { $set: { responseStatus: "Assigned", respondedAt: new Date() } }
    );

    // Odoo is told who was picked, but not about a demo that does not exist.
    if (lead.odooLeadId) {
      try {
        await updateLeadAssignment(lead.odooLeadId, {
          tutorName: tutor.name,
          tutorCode: tutor.tutorCode || "",
          tutorPhone: whatsappNumber,
          keepStatus: lead.status === "Enrolled",
        });
      } catch (err) {
        console.error("Odoo update lead assignment error:", err.message);
      }
    }

    if (!whatsappNumber) {
      return res.json({
        message: "Tutor recorded, but there is no WhatsApp number to tell them on",
        sent: false,
        dryRun: false,
        recorded: true,
        tutorName: tutor.name,
        failureReason: "No WhatsApp number available for tutor",
      });
    }

    const sendResult = await sendWhatsAppToTutor({
      phoneNumber: whatsappNumber,
      messageBody,
      templateName,
      templateVars,
      forceTemplate: true, // always the template, never plain text
    });

    res.json({
      message: sendResult.success
        ? "Tutor recorded and told they were selected"
        : "Tutor recorded, but the message did not go",
      sent: sendResult.success,
      dryRun: false,
      recorded: true,
      tutorName: tutor.name,
      usedTemplate: sendResult.usedTemplate,
      messageId: sendResult.messageId || null,
      failureReason: sendResult.failureReason || "",
      templateName,
    });
  } catch (error) {
    console.error("Select tutor error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// PUT update broadcast log response status (manual admin update)
// PUT /api/parent-enquiries/broadcast-logs/:logId/response
// =============================================================
router.put("/broadcast-logs/:logId/response", verifyToken(["admin"]), async (req, res) => {
  try {
    const { responseStatus } = req.body;
    const allowedResponses = [
      "No Response", "Interested", "Not Interested", "Accepted",
      "Rejected", "Assigned", "Joined",
    ];

    if (!allowedResponses.includes(responseStatus)) {
      return res.status(400).json({ message: "Invalid response status." });
    }

    const log = await BroadcastLog.findByIdAndUpdate(
      req.params.logId,
      {
        responseStatus,
        respondedAt: new Date(),
      },
      { new: true }
    );

    if (!log) return res.status(404).json({ message: "Broadcast log not found." });
    res.json(log);
  } catch (error) {
    console.error("Update broadcast log response error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// GET recommend tutors for a parent lead
// GET /api/parent-enquiries/:leadId/recommend-tutors
// Returns 4-bucket recommendations: exact, nearby, city, backup
// Each tutor includes matchPercentage, distanceKm, reason, recommendationType
// =============================================================
router.get("/:leadId/recommend-tutors", verifyToken(["admin"]), async (req, res) => {
  try {
    const lead = await ParentEnquiry.findById(req.params.leadId).lean();
    if (!lead) return res.status(404).json({ message: "Lead not found" });

    const parsedAddr = parseAddress(lead.address);
    const params = buildParamsFromLead(lead, parsedAddr);
    const recommendations = await getRecommendations(params);

    res.json({
      lead: {
        _id: lead._id,
        requirementId: lead.requirementId,
        parentName: lead.parentName,
        area: lead.area,
        city: lead.city,
        pincode: lead.pincode,
        status: lead.status,
      },
      params: {
        grade: params.grade,
        subjects: params.subjects,
        area: params.area,
        city: params.city,
        pincode: params.pincode,
        timing: params.timing,
        gender: params.gender,
      },
      recommendations,
    });
  } catch (error) {
    console.error("Recommend tutors error:", error);
    res.status(500).json({ message: error.message });
  }
});



// =============================================================
// POST retry a failed broadcast log entry
// POST /api/parent-enquiries/broadcast-logs/:logId/retry
// =============================================================
router.post("/broadcast-logs/:logId/retry", verifyToken(["admin"]), async (req, res) => {
  try {
    const log = await BroadcastLog.findById(req.params.logId);
    if (!log) return res.status(404).json({ message: "Broadcast log not found." });

    if (log.status !== "Failed") {
      return res.status(400).json({ message: "Only Failed broadcasts can be retried." });
    }

    // Check if this is a permanent failure â€” should not retry
    if (log.failureReason && isPermanentFailure(log.failureReason)) {
      return res.status(400).json({
        message: `This failure reason ("${log.failureReason}") is permanent and cannot be retried.`,
      });
    }

    if (log.retryCount >= 3) {
      return res.status(400).json({ message: "Maximum retry count (3) reached." });
    }

    const tutor = await Tutor.findById(log.tutorId);
    if (!tutor) return res.status(404).json({ message: "Tutor not found." });

    const lead = await ParentEnquiry.findById(log.leadId);
    if (!lead) return res.status(404).json({ message: "Lead not found." });

    // Update status to Sending
    await BroadcastLog.findByIdAndUpdate(log._id, {
      status: "Sending",
      lastRetryAt: new Date(),
    });

    const whatsappNumber = tutor.whatsapp || tutor.phone || "";
    if (!whatsappNumber) {
      await BroadcastLog.findByIdAndUpdate(log._id, {
        status: "Failed",
        failureReason: "No WhatsApp number available",
        retryCount: log.retryCount + 1,
      });
      return res.status(400).json({ message: "No WhatsApp number available for this tutor." });
    }

    // An invitation is retried on the current invite template with its
    // details filled in, never as plain text.
    const invite = log.broadcastType === "requirement" ? await chooseRequirementTemplate() : null;
    const sendResult = invite
      ? await sendWhatsAppToTutor({
          phoneNumber: whatsappNumber,
          messageBody: log.message,
          templateName: invite.templateName,
          templateLang: "en",
          templateVars: invite.buildVars(tutor.name, lead, lead.wards?.[0] || {}),
          forceTemplate: true,
        })
      : await sendWhatsAppToTutor({
          phoneNumber: whatsappNumber,
          messageBody: log.message,
          templateName: log.templateName || undefined,
          forceTemplate: log.usedTemplate || false,
        });

    const updatedLog = await BroadcastLog.findByIdAndUpdate(
      log._id,
      {
        status: sendResult.success ? "Sent" : "Failed",
        failureReason: sendResult.failureReason || "",
        retryCount: log.retryCount + 1 + (sendResult.retryCount || 0),
        whatsappMessageId: sendResult.messageId || log.whatsappMessageId,
        lastRetryAt: new Date(),
        ...(invite ? { usedTemplate: sendResult.usedTemplate || false, templateName: sendResult.usedTemplate ? invite.templateName : "" } : {}),
      },
      { new: true }
    );

    res.json({
      message: sendResult.success ? "Retry successful" : "Retry failed",
      log: updatedLog,
      failureReason: sendResult.failureReason || "",
    });
  } catch (error) {
    console.error("Retry broadcast error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// POST WhatsApp reply webhook
// POST /api/parent-enquiries/webhook/whatsapp-reply
//
// Called by Odoo or Meta when a tutor replies to a WhatsApp message.
// Secured by X-Webhook-Secret header.
// =============================================================
router.post("/webhook/whatsapp-reply", async (req, res) => {
  try {
    const webhookSecret = req.headers["x-webhook-secret"];
    const expectedSecret = process.env.WEBHOOK_SECRET;

    if (expectedSecret && webhookSecret !== expectedSecret) {
      return res.status(403).json({ message: "Unauthorized webhook call." });
    }

    const { phone, message, messageId } = req.body;
    if (!phone || !message) {
      return res.status(400).json({ message: "phone and message are required." });
    }

    const replyText = String(message).trim().toLowerCase();
    let responseStatus = null;

    // â”€â”€ Expanded keyword recognition â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    // Not Interested checked FIRST to prevent "not interested" matching "interested"
    const NOT_INTERESTED_KEYWORDS = [
      "not interested", "nahi", "no", "nope", "reject", "not available", "pass this time", "i'll pass", "i’ll pass",
      "busy", "later", "unavailable", "mat karo", "band karo", "cancel",
    ];
    const INTERESTED_KEYWORDS = [
      "interested", "available", "yes", "accept", "ok", "okay", "confirm",
      "ji", "haan", "han", "ha", "chalega", "bilkul", "zaroor", "theek",
    ];

    if (NOT_INTERESTED_KEYWORDS.some((k) => replyText.includes(k))) {
      responseStatus = "Not Interested";
    } else if (INTERESTED_KEYWORDS.some((k) => replyText.includes(k))) {
      responseStatus = "Interested";
    }

    if (!responseStatus) {
      // Not a clear YES/NO â€” log but don't update
      console.log(`[Webhook] Ambiguous reply from ${phone}: "${message}"`);
      return res.json({ message: "Reply received but not a clear YES/NO.", processed: false });
    }

    // Find the tutor by phone number
    const tutor = await Tutor.findOne({
      $or: [
        { whatsapp: { $regex: phone.slice(-10) } },
        { phone: { $regex: phone.slice(-10) } },
      ],
    });

    if (!tutor) {
      console.warn(`[Webhook] No tutor found for phone: ${phone}`);
      return res.json({ message: "Tutor not found for this phone number.", processed: false });
    }

    // Find the most recent broadcast log for this tutor that has No Response
    const latestLog = await BroadcastLog.findOne({
      tutorId: tutor._id,
      responseStatus: "No Response",
      status: { $in: ["Sent", "Delivered", "Read"] },
    }).sort({ time: -1 });

    if (!latestLog) {
      console.warn(`[Webhook] No pending broadcast log found for tutor: ${tutor.name}`);
      return res.json({ message: "No pending broadcast log found.", processed: false });
    }

    await BroadcastLog.findByIdAndUpdate(latestLog._id, {
      responseStatus,
      respondedAt: new Date(),
      status: "Replied",
      whatsappMessageId: messageId || latestLog.whatsappMessageId,
    });

    console.log(`[Webhook] Updated broadcast log ${latestLog._id} â€” Tutor ${tutor.name} replied: ${responseStatus}`);

    // â”€â”€ Sync response to Odoo chatter â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    // Fetch the lead to get odooLeadId
    if (latestLog.leadId) {
      const lead = await ParentEnquiry.findById(latestLog.leadId).select("odooLeadId requirementId");
      if (lead?.odooLeadId) {
        const emoji = responseStatus === "Interested" ? "âœ…" : "âŒ";
        const chatterMsg =
          `${emoji} Tutor <b>${tutor.name}</b> (${tutor.tutorCode || tutor.phone}) ` +
          `replied: <b>${responseStatus}</b> for requirement <b>${lead.requirementId}</b>`;

        addOdooChatterMessage(lead.odooLeadId, chatterMsg).catch((err) =>
          console.warn("[Webhook] Odoo chatter sync failed:", err.message)
        );
      }
    }

    res.json({
      message: "Reply processed successfully.",
      responseStatus,
      tutorName: tutor.name,
      logId: latestLog._id,
      processed: true,
    });
  } catch (error) {
    console.error("WhatsApp webhook error:", error);
    res.status(500).json({ message: error.message });
  }
});


/**
 * Automatically match and broadcast parent enquiry details to the top 10 matched tutors.
 * Tutors who are already approved & onboarded get the requirement message template.
 * Unboarded tutors get the Tutor Agreement onboarding template first.
 */
async function autoBroadcastTutorsForLead(leadData) {

  try {
    const lead = await ParentEnquiry.findById(leadData._id);
    if (!lead) {
      console.error(`[Auto-Broadcast] Lead not found for ID: ${leadData._id}`);
      return;
    }

    console.log(`[Auto-Broadcast] Starting matching for Lead ID: ${lead._id} (${lead.requirementId || "N/A"})`);

    const firstWard = lead.wards?.[0] || {};
    const parsedAddr = parseAddress(lead.address);
    const params = {
      pincode: lead.pincode || parsedAddr.pincode || "",
      area: lead.area || parsedAddr.area || "",
      locality: lead.locality || parsedAddr.locality || "",
      landmark: lead.landmark || parsedAddr.landmark || "",
      city: lead.city || parsedAddr.city || lead.geoInfo?.city || "",
      district: lead.district || parsedAddr.district || "",
      state: lead.state || parsedAddr.state || lead.geoInfo?.region || "",
      grade: firstWard.classGrade || "",
      board: firstWard.curriculum || "",
      subjects: Array.isArray(firstWard.subjectsNeeded) ? firstWard.subjectsNeeded : [],
      timing: lead.preferredTime || "",
      gender: lead.preferredGender || "No Preference",
      latitude: lead.latitude || null,
      longitude: lead.longitude || null,
    };

    const query = buildCentralizedQuery(params);
    const tutors = await Tutor.find(query);
    console.log(`[Auto-Broadcast] Found ${tutors.length} approved/unblocked tutors from base query.`);

    const scoredTutors = tutors
      .map((tutor) => {
        const scoreInfo = calculateTutorScore(params, tutor);
        return {
          ...tutor.toObject(),
          _id: tutor._id,
          matchScore: scoreInfo.score,
          matchPercentage: scoreInfo.percentage,
          locationScore: scoreInfo.locationScore,
          distanceKm: scoreInfo.distanceKm,
          distanceTier: scoreInfo.distanceTier,
        };
      })
      .filter((t) => {
        const hasLocationCriteria = !!(
          params.pincode ||
          params.area ||
          params.locality ||
          params.landmark ||
          params.city ||
          params.district ||
          params.state
        );
        if (hasLocationCriteria && t.locationScore === 0) {
          return false;
        }
        return t.matchPercentage > 0;
      })
      .sort(compareTutors);

    // Take top 10 best-matched tutors
    const topTutors = scoredTutors.slice(0, 10);
    if (topTutors.length === 0) {
      console.log(`[Auto-Broadcast] No matched tutors found for Lead ID: ${lead._id}`);
      return;
    }

    console.log(`[Auto-Broadcast] Broadcasting to top ${topTutors.length} best-matched tutors:`, topTutors.map((t) => t.name).join(", "));
    const reqId = lead.requirementId || "REQ-XXXXX";

    for (const scoredTutor of topTutors) {
      const tutor = await Tutor.findById(scoredTutor._id);
      if (!tutor) continue;

      const isApproved = tutor.status === "approved";
      const isOnboarded = tutor.onboardingCompleted === true;
      // Most approved tutors were never marked onboarded, so by default they
      // are treated as new sign-ups and get an onboarding message rather than
      // the requirement. Setting REQUIREMENT_IGNORES_ONBOARDING=true sends the
      // requirement to every approved tutor instead. Off by default: turning it
      // on changes who hears about tuitions, so it is a deliberate choice.
      const isNewTutorWorkflow = requirementIgnoresOnboarding()
        ? !isApproved
        : !(isApproved && isOnboarded);

      if (isNewTutorWorkflow) {
        // Workflow 1: Send Tutor Agreement/Onboarding (once only)
        if (tutor.onboardingMessageSentAt) {
          console.log(`[Auto-Broadcast] Onboarding already sent for tutor ${tutor.name}. Skipping.`);
          continue;
        }

        const messageBody = buildOnboardingMessage(tutor.name);
        const log = new BroadcastLog({
          tutorId: tutor._id,
          tutorName: tutor.name,
          tutorPhone: tutor.whatsapp || tutor.phone || "",
          tutorCode: tutor.tutorCode || "",
          requirementId: reqId,
          leadId: lead._id,
          type: "whatsapp",
          message: messageBody,
          status: "Sending",
          adminName: "System Auto-Broadcast",
          adminEmail: "system@saraswatitutorial.com",
          broadcastType: "onboarding",
        });
        await log.save();

        const whatsappNumber = tutor.whatsapp || tutor.phone || "";
        if (!whatsappNumber) {
          await BroadcastLog.findByIdAndUpdate(log._id, {
            status: "Failed",
            failureReason: "No WhatsApp number available",
          });
          continue;
        }

        // Get sign link
        let tutorSignLink = "";
        let tutorSignRequestId = null;
        try {
          const uid = await getOdooUid();
          const searchDomains = [];
          if (tutor.email) {
            searchDomains.push([["signer_email", "=", tutor.email.trim()]]);
          }
          const cleanPhone = String(whatsappNumber).replace(/\D/g, "").slice(-10);
          if (cleanPhone) {
            searchDomains.push([["sms_number", "like", cleanPhone]]);
          }

          for (const domain of searchDomains) {
            const signItems = await callOdooMethod(
              uid,
              "sign.request.item",
              "search_read",
              [domain],
              { fields: ["id", "sign_request_id", "document_link", "state"], limit: 1, order: "id desc" }
            );
            if (signItems && signItems.length > 0 && signItems[0].document_link) {
              tutorSignLink = signItems[0].document_link;
              tutorSignRequestId = signItems[0].sign_request_id?.[0] || null;
              break;
            }
          }
        } catch (signErr) {
          console.error(`[Auto-Broadcast] Error fetching sign request for ${tutor.name}:`, signErr.message);
        }

        if (!tutorSignLink) {
          const odooBaseUrl = (process.env.ODOO_URL || "https://odoo.saraswatitutorial.com").replace(/\/+$/, "");
          tutorSignLink = `${odooBaseUrl}/sign`;
        }

        const sendResult = await sendWhatsAppToTutor({
          phoneNumber: whatsappNumber,
          messageBody,
          templateName: process.env.WHATSAPP_ONBOARDING_TEMPLATE_NAME || "tutor_agreement4",
          templateLang: "en",
          templateVars: {
            tutor_name: tutor.name || "Tutor", // {{1}} of tutor_agreement4
            button_dynamic_url_1: tutorSignLink,
          },
          resId: tutorSignRequestId,
        });

        await BroadcastLog.findByIdAndUpdate(log._id, {
          status: sendResult.success ? "Sent" : "Failed",
          failureReason: sendResult.failureReason || "",
          retryCount: sendResult.retryCount || 0,
          whatsappMessageId: sendResult.messageId || "",
          usedTemplate: sendResult.usedTemplate || false,
          templateName: sendResult.usedTemplate ? (process.env.WHATSAPP_ONBOARDING_TEMPLATE_NAME || "tutor_agreement4") : "",
        });

        if (sendResult.success) {
          tutor.onboardingMessageSentAt = new Date();
          await tutor.save();
        }

      } else {
        // Workflow 2: Existing Approved & Onboarded Tutor (Tuition Requirement Notification)
        const messageBody = buildBroadcastMessage(tutor.name, lead, firstWard, scoredTutor.distanceTier);

        const log = new BroadcastLog({
          tutorId: tutor._id,
          tutorName: tutor.name,
          tutorPhone: tutor.whatsapp || tutor.phone || "",
          tutorCode: tutor.tutorCode || "",
          requirementId: reqId,
          leadId: lead._id,
          type: "whatsapp",
          message: messageBody,
          status: "Sending",
          adminName: "System Auto-Broadcast",
          adminEmail: "system@saraswatitutorial.com",
          distanceKm: scoredTutor.distanceKm,
          matchPercentage: scoredTutor.matchPercentage,
          broadcastType: "requirement",
        });
        await log.save();

        const whatsappNumber = tutor.whatsapp || tutor.phone || "";
        if (!whatsappNumber) {
          await BroadcastLog.findByIdAndUpdate(log._id, {
            status: "Failed",
            failureReason: "No WhatsApp number available",
          });
          continue;
        }

        // The first approved invite template (v7, then v6, …).
        const { templateName, buildVars } = await chooseRequirementTemplate();

        const sendResult = await sendWhatsAppToTutor({
          phoneNumber: whatsappNumber,
          messageBody,
          templateName,
          templateLang: "en",
          templateVars: buildVars(tutor.name, lead, firstWard),
          // Always the template, never plain text (see above).
          forceTemplate: true,
        });

        await BroadcastLog.findByIdAndUpdate(log._id, {
          status: sendResult.success ? "Sent" : "Failed",
          failureReason: sendResult.failureReason || "",
          retryCount: sendResult.retryCount || 0,
          whatsappMessageId: sendResult.messageId || "",
          usedTemplate: sendResult.usedTemplate || false,
          templateName: sendResult.usedTemplate ? templateName : "",
        });
      }
    }
  } catch (err) {
    console.error("[Auto-Broadcast] Critical error in automatic matching and broadcast:", err.message, err);
  }
}

export default router;
