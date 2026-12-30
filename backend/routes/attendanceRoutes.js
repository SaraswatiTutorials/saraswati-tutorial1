import express from "express";
import jwt from "jsonwebtoken";
import Tutor from "../models/Tutor.js";
import ParentEnquiry from "../models/ParentEnquiry.js";
import Attendance from "../models/Attendance.js";
import Assignment from "../models/Assignment.js";
import {
  updateLead,
  syncAttendanceLogToOdoo,
  syncLeadAttendanceSummaryToOdoo,
  deleteOdooAttendanceLog,
} from "../utils/odooService.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { tutorLoginQuery, parentPhoneQuery } from "../utils/loginMatch.js";
import { findPartialTutorForLogin, findTutorAccount } from "../utils/tutorAccount.js";
import { assignPartialTutorCode } from "../utils/tutorCodes.js";
import {
  parseClassTime,
  usualClassTime,
  formatClassTimeRange,
  classMinutes,
  logMinutes,
  plannedClassMinutes,
} from "../utils/classTime.js";
import { summarizeTutorHours } from "../utils/tutorHours.js";
import {
  withStudentLock,
  addOneMonth,
  cycleFilterFor,
  advanceToNextCycle,
  completeCycle,
  cycleForClassDate,
  moveToCycle,
  refreshPastCycleCount,
  todayIST,
} from "../utils/packageCycle.js";
import { billingCycleOf, cardForTutor, cycleForTutor, moveBillingDate } from "../utils/billingCycle.js";

export { addOneMonth };

const router = express.Router();

// Admins act for any tutor; a tutor's token only covers their own id
function isOwnTutorId(req, tutorId) {
  return req.user?.role !== "tutor" || (tutorId != null && String(tutorId) === String(req.user.id));
}

// Tutors are not shown how many classes are done or left; the admin and parent are
const isTutor = (req) => req.user?.role === "tutor";

// =============================================================
// Helper: Date operations and cycle breakdown calculations
// =============================================================
// "5 Jan – 4 Feb", or "From 5 Jan" for a cycle that is still open (no end date)
export function formatDateRange(startDate, endDate) {
  if (!startDate) return "";
  const parsePart = (str) => {
    try {
      const parts = str.split("-");
      if (parts.length === 3) {
        const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
        return d.toLocaleDateString("en-US", { day: "numeric", month: "short" });
      }
    } catch (e) {}
    return str;
  };
  if (!endDate) return `From ${parsePart(startDate)}`;
  return `${parsePart(startDate)} – ${parsePart(endDate)}`;
}

export function computeCycleBreakdown(lead, allLogs) {
  const currentCycle = lead.currentPackageCycle || 1;
  const totalClassesPerCycle = lead.totalClasses || 12;

  // Group logs by cycle (treating missing/null packageCycle as Cycle 1)
  const logsByCycle = {};
  allLogs.forEach((log) => {
    const c = log.packageCycle || 1;
    if (!logsByCycle[c]) logsByCycle[c] = [];
    logsByCycle[c].push(log);
  });

  const maxCycle = Math.max(
    currentCycle,
    ...Object.keys(logsByCycle).map(Number),
    ...(lead.packageHistory || []).map((p) => p.cycle || 1),
    1
  );

  const cycles = [];
  for (let c = 1; c <= maxCycle; c++) {
    const cycleLogs = logsByCycle[c] || [];
    cycleLogs.sort((a, b) => {
      const dComp = (a.date || "").localeCompare(b.date || "");
      if (dComp !== 0) return dComp;
      return new Date(a.timestamp || 0) - new Date(b.timestamp || 0);
    });

    const doneCount = cycleLogs.filter((l) => l.status === "Done").length;
    const missedCount = cycleLogs.filter((l) => l.status === "Missed").length;
    // Hours taught this month (Done classes only; records without a class time count as 0)
    const doneMinutes = cycleLogs
      .filter((l) => l.status === "Done")
      .reduce((sum, l) => sum + (logMinutes(l) || 0), 0);

    // Check archived history if available
    const historyEntry = (lead.packageHistory || []).find((h) => h.cycle === c);
    const scheduled = historyEntry?.totalClasses || totalClassesPerCycle;
    const remaining = Math.max(0, scheduled - doneCount);

    const isPastCycle = c < currentCycle;
    const isCompleted = isPastCycle || (doneCount >= scheduled && scheduled > 0);
    const status = isCompleted ? "Completed" : (c === currentCycle ? "Active" : "Upcoming");

    // Cycle dates: a finished cycle runs from its first class to its last. An open cycle
    // has no end date, because it stays open until all its classes are marked, and a
    // cycle with no class yet has no dates at all.
    let startDate = "";
    let endDate = "";

    if (cycleLogs.length > 0) {
      startDate = cycleLogs[0].date;
      if (isCompleted) endDate = cycleLogs[cycleLogs.length - 1].date;
    }

    cycles.push({
      cycleNumber: c,
      monthNumber: c,
      monthLabel: `Month ${c} (Cycle ${c})`,
      cycleName: `Month ${c}`,
      startDate,
      endDate,
      dateRangeDisplay: formatDateRange(startDate, endDate),
      totalScheduled: scheduled,
      completedCount: doneCount,
      missedCount,
      doneMinutes,
      remainingCount: remaining,
      status,
      logs: cycleLogs,
    });
  }

  return cycles;
}

// =============================================================
// Helper: Get student card with authoritative multi-cycle status
// =============================================================
export async function formatStudentCard(lead) {
  const currentCycle = lead.currentPackageCycle || 1;
  const total = lead.totalClasses || 12;

  // Retrieve all attendance logs for this student/parent enquiry
  const allLogs = await Attendance.find({ parentEnquiryId: lead._id }).sort({ date: 1, timestamp: 1 });

  // Compute multi-cycle breakdown
  const cycles = computeCycleBreakdown(lead, allLogs);
  const activeCycleData = cycles.find((c) => c.cycleNumber === currentCycle) || cycles[cycles.length - 1];

  const completed = activeCycleData ? activeCycleData.completedCount : 0;
  const missed = activeCycleData ? activeCycleData.missedCount : 0;
  const remaining = activeCycleData ? activeCycleData.remainingCount : Math.max(0, total - completed);
  const packageStatus = activeCycleData ? (activeCycleData.status === "Completed" ? "completed" : "active") : "active";

  // Keep Lead document state in sync with single source of truth without erasing
  if (lead.completedClasses !== completed || lead.packageStatus !== packageStatus) {
    lead.completedClasses = completed;
    lead.packageStatus = packageStatus;
    await lead.save({ validateBeforeSave: false }).catch(() => {});
  }

  const latestLog = allLogs.length > 0 ? allLogs[allLogs.length - 1] : null;
  const studentName = lead.wards?.map((w) => w.studentName).join(", ") || "Unknown Student";

  return {
    _id: lead._id,
    studentName,
    tutorName: lead.assignedTutor || "Not Assigned",
    assignedTutorId: lead.assignedTutorId || null,
    requirementId: lead.requirementId || "REQ-N/A",
    studentPhoto: lead.studentPhoto || "",
    totalClasses: total,
    completedClasses: completed,
    remainingClasses: remaining,
    missedClasses: missed,
    currentPackageCycle: currentCycle,
    currentMonthNumber: currentCycle,
    currentMonthLabel: activeCycleData?.monthLabel || `Month ${currentCycle}`,
    cycleStartDate: activeCycleData?.startDate || "",
    cycleEndDate: activeCycleData?.endDate || "",
    cycleDateRange: activeCycleData?.dateRangeDisplay || "",
    packageStatus,
    billingCycle: billingCycleOf(lead, allLogs),
    packageHistory: lead.packageHistory || [],
    cycles: cycles.map((c) => ({
      cycleNumber: c.cycleNumber,
      monthNumber: c.monthNumber,
      monthLabel: c.monthLabel,
      cycleName: c.cycleName,
      startDate: c.startDate,
      endDate: c.endDate,
      dateRangeDisplay: c.dateRangeDisplay,
      totalScheduled: c.totalScheduled,
      completedCount: c.completedCount,
      missedCount: c.missedCount,
      doneMinutes: c.doneMinutes,
      remainingCount: c.remainingCount,
      status: c.status,
    })),
    classSchedule: lead.classSchedule || lead.preferredTime || "Not Scheduled",
    classDuration: lead.classDuration || "Not provided",
    usualClassStartTime: usualClassTime(lead).start,
    usualClassEndTime: usualClassTime(lead).end,
    plannedClassMinutes: plannedClassMinutes(lead),
    currentAttendanceStatus: latestLog ? latestLog.status : "Pending",
    latestLogDate: latestLog ? latestLog.date : null,
    latestLogTopics: latestLog ? latestLog.topicsCovered : "",
    leadStatus: lead.status,
  };
}

// =============================================================
// POST: Tutor Login (by tutorCode, email, or phone)
// =============================================================
router.post("/tutor-login", async (req, res) => {
  try {
    const { identifier } = req.body;
    if (!identifier) {
      return res.status(400).json({ message: "Enter your Tutor Code or mobile number." });
    }
    if (String(identifier).includes("@")) {
      return res.status(400).json({ message: "Sign in with your Tutor Code or mobile number. Email sign-in is not available." });
    }

    const query = tutorLoginQuery(identifier);
    // The same number can sit on more than one record (an old duplicate, a
    // second registration). The approved one wins, then one still pending.
    let tutor = query
      ? (await Tutor.findOne({ ...query, status: "approved" }))
        || (await Tutor.findOne({ ...query, status: "pending" }))
        || (await Tutor.findOne(query))
      : null;

    // Approved and pending tutors log in; the portal tells a pending tutor
    // that their profile is waiting for approval. Rejected tutors don't.
    const canLogIn = (t) => !!t && (t.status === "approved" || t.status === "pending");

    // A partial tutor (short sign-up form) logs in with their tutor ID or
    // WhatsApp number. An approved registered tutor always comes first.
    if (!canLogIn(tutor)) {
      const partial = await findPartialTutorForLogin(identifier);
      // Already completed the full registration: log in as that tutor
      const became = partial?.registeredTutorId ? await Tutor.findById(partial.registeredTutorId) : null;
      if (canLogIn(became)) {
        tutor = became;
      } else if (partial && !partial.registeredTutorId) {
        if (!partial.tutorCode) {
          try {
            const { listOdooTutorCodes } = await import("../utils/odooService.js");
            await assignPartialTutorCode(partial, {
              readOdooCodes: typeof listOdooTutorCodes === "function" ? () => listOdooTutorCodes() : async () => null,
            });
          } catch (codeErr) {
            console.error("[Tutor Login] Tutor ID not given:", codeErr.message);
          }
        }
        const token = jwt.sign(
          { id: partial._id, name: partial.name, role: "tutor", partial: true },
          process.env.JWT_SECRET || "secretkey",
          { expiresIn: "30d" }
        );
        return res.json({
          success: true,
          token,
          tutor: {
            id: partial._id,
            name: partial.name,
            tutorCode: partial.tutorCode || "",
            email: "",
            phone: partial.whatsapp || "",
            photo: partial.photo || "",
            isPartial: true,
          },
        });
      }
    }

    if (!tutor) {
      return res.status(401).json({ message: "Tutor not found with the provided credentials." });
    }

    if (!canLogIn(tutor)) {
      return res.status(403).json({ message: "Your tutor profile was not approved. Please contact the Saraswati Tutorials team." });
    }

    // Sign JWT token
    const token = jwt.sign(
      { id: tutor._id, name: tutor.name, role: "tutor" },
      process.env.JWT_SECRET || "secretkey",
      { expiresIn: "30d" }
    );

    res.json({
      success: true,
      token,
      tutor: {
        id: tutor._id,
        name: tutor.name,
        tutorCode: tutor.tutorCode,
        email: tutor.email,
        phone: tutor.phone,
        photo: tutor.photo || "",
        status: tutor.status,
      },
    });
  } catch (error) {
    console.error("Tutor login error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// GET: Tutor's Active Students
// =============================================================
router.get("/tutor/:tutorId/students", verifyToken(["admin", "tutor"]), async (req, res) => {
  try {
    const { tutorId } = req.params;
    if (!isOwnTutorId(req, tutorId)) {
      return res.status(403).json({ message: "You can only view your own students." });
    }

    // Retrieve active student parent enquiries for this tutor
    // Exclude cancelled/rejected/lost
    const activeLeads = await ParentEnquiry.find({
      assignedTutorId: tutorId,
      status: { $nin: ["Lost", "Rejected", "Demo Cancelled", "Cancelled"] },
    }).sort({ createdAt: -1 });

    const studentCards = await Promise.all(
      activeLeads.map(lead => formatStudentCard(lead))
    );

    res.json({ success: true, students: isTutor(req) ? studentCards.map(cardForTutor) : studentCards });
  } catch (error) {
    console.error("Fetch tutor students error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// POST: Mark Attendance (Done / Missed) - Idempotent & Editable
// =============================================================
router.post("/mark", verifyToken(["admin", "tutor"]), (req, res) =>
  // One request per student at a time: a double tap can't insert the same class twice,
  // and two classes marked together can't both close the cycle and skip a month
  withStudentLock(String(req.body?.parentEnquiryId), async () => {
  try {
    const {
      parentEnquiryId,
      tutorId,
      status,
      topicsCovered,
      missedReason,
      customReason,
      date,
      classStartTime,
      classEndTime,
    } = req.body;

    if (!parentEnquiryId || !tutorId || !status || !date) {
      return res.status(400).json({ success: false, message: "Missing required fields (parentEnquiryId, tutorId, status, date)." });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ success: false, message: "Date must be in YYYY-MM-DD format." });
    }

    // A future date files the class in the wrong cycle and later collides with the real class that day
    if (date > todayIST()) {
      return res.status(400).json({ success: false, message: "Attendance can't be marked for a future date." });
    }

    if (status === "Done" && !topicsCovered?.trim()) {
      return res.status(400).json({ success: false, message: "Topics covered is required for completed classes." });
    }

    if (status === "Missed" && !missedReason?.trim()) {
      return res.status(400).json({ success: false, message: "Reason is required for missed classes." });
    }

    if (status === "Missed" && missedReason === "Other" && !customReason?.trim()) {
      return res.status(400).json({ success: false, message: "Custom reason description is required." });
    }

    // Class time is optional (older app versions don't send it) but must be valid when sent
    const classTime = parseClassTime(classStartTime, classEndTime);
    if (!classTime.ok) {
      return res.status(400).json({ success: false, message: classTime.message });
    }

    // Fetch parent enquiry and tutor info
    const lead = await ParentEnquiry.findById(parentEnquiryId);
    if (!lead) return res.status(404).json({ success: false, message: "Student enquiry not found." });

    if (!isOwnTutorId(req, tutorId) || !isOwnTutorId(req, lead.assignedTutorId)) {
      return res.status(403).json({ success: false, message: "You can only mark attendance for your own students." });
    }

    // A registered tutor, or a partial tutor assigned from Panel 2
    const tutor = await findTutorAccount(tutorId);
    if (!tutor) return res.status(404).json({ success: false, message: "Tutor not found." });

    // A new class goes into the next cycle only if the current one is already full
    // (e.g. completed before auto-advance existed). A cycle never ends by date:
    // it stays open until all its classes are marked.
    if (!(await Attendance.exists({ parentEnquiryId: lead._id, date }))) {
      const endedCycle = lead.currentPackageCycle || 1;
      const doneInCycle = await Attendance.countDocuments({
        parentEnquiryId: lead._id,
        ...cycleFilterFor(endedCycle),
        status: "Done",
      });
      if (doneInCycle >= (lead.totalClasses || 12)) {
        await completeCycle(lead, doneInCycle);
      }
    }

    const activeCycle = lead.currentPackageCycle || 1;
    const activeTotal = lead.totalClasses || 12;
    const cycleFilter = cycleFilterFor(activeCycle);

    // Check if an attendance record for this student and date already exists
    let existing = await Attendance.findOne({
      parentEnquiryId: lead._id,
      ...cycleFilter,
      date,
    });

    // Fallback search across student and date regardless of cycle
    if (!existing) {
      existing = await Attendance.findOne({
        parentEnquiryId: lead._id,
        date,
      });
    }

    let attendanceDoc = null;
    let isUpdate = false;

    if (existing) {
      // ── UPDATE EXISTING ATTENDANCE RECORD (NO FALSE SUCCESS, NO DUPLICATES) ──
      isUpdate = true;
      existing.status = status;
      if (status === "Done") {
        existing.topicsCovered = topicsCovered?.trim() || "";
        existing.missedReason = "";
        existing.customReason = "";
      } else if (status === "Missed") {
        existing.topicsCovered = "";
        existing.missedReason = missedReason || "";
        existing.customReason = missedReason === "Other" ? (customReason?.trim() || "") : "";
      }
      if (classTime.provided) {
        existing.classStartTime = classTime.start;
        existing.classEndTime = classTime.end;
        existing.durationMinutes = classMinutes(classTime.start, classTime.end);
      }
      existing.tutorId = tutor._id;
      existing.tutorName = tutor.name;
      // Records saved without a cycle belong to Cycle 1 (see cycleFilterFor)
      if (!existing.packageCycle) existing.packageCycle = 1;
      existing.timestamp = new Date();

      if (!existing.externalAttendanceId) {
        existing.externalAttendanceId = `ATT-${existing._id}`;
      }
      if (!existing.websiteStudentId && lead.websiteStudentId) {
        existing.websiteStudentId = lead.websiteStudentId;
      }

      await existing.save();
      attendanceDoc = existing;
    } else {
      // ── CREATE NEW ATTENDANCE RECORD ─────────────────────────────
      isUpdate = false;
      const classCycle = await cycleForClassDate(lead, date);
      const countInCycle = await Attendance.countDocuments({
        parentEnquiryId: lead._id,
        ...cycleFilterFor(classCycle),
      });
      const sessionNumber = countInCycle + 1;

      attendanceDoc = new Attendance({
        parentEnquiryId: lead._id,
        studentName: lead.wards?.map((w) => w.studentName).join(", ") || "Unknown Student",
        requirementId: lead.requirementId || "REQ-N/A",
        websiteStudentId: lead.websiteStudentId || "",
        tutorId: tutor._id,
        tutorName: tutor.name,
        packageCycle: classCycle,
        sessionNumber,
        status,
        topicsCovered: status === "Done" ? (topicsCovered?.trim() || "") : "",
        missedReason: status === "Missed" ? (missedReason || "") : "",
        customReason: status === "Missed" && missedReason === "Other" ? (customReason?.trim() || "") : "",
        date,
        classStartTime: classTime.provided ? classTime.start : "",
        classEndTime: classTime.provided ? classTime.end : "",
        durationMinutes: classTime.provided ? classMinutes(classTime.start, classTime.end) : null,
      });

      // Stable externalAttendanceId (uses MongoDB _id)
      if (!attendanceDoc.externalAttendanceId) {
        attendanceDoc.externalAttendanceId = `ATT-${attendanceDoc._id}`;
      }

      await attendanceDoc.save();
    }

    const logCycle = attendanceDoc.packageCycle || 1;

    // Recalculate completed count for active cycle
    const newCompletedCount = await Attendance.countDocuments({
      parentEnquiryId: lead._id,
      ...cycleFilter,
      status: "Done",
    });

    let cycleNotice = "";
    const cycleCompleted = logCycle === activeCycle && newCompletedCount >= activeTotal && activeTotal > 0;
    if (logCycle !== activeCycle) {
      // Class for an earlier cycle: update that cycle's archived count, the current cycle is unchanged
      const past = await refreshPastCycleCount(lead, logCycle);
      if (past.changed) await lead.save({ validateBeforeSave: false });
      cycleNotice = ` Counted in Month ${logCycle}${isTutor(req) ? "" : ` (${past.done}/${past.total} classes)`}.`;
    } else if (cycleCompleted) {
      // All classes done: archive this cycle and start the next one automatically
      await completeCycle(lead, newCompletedCount);
      cycleNotice = ` Month ${activeCycle} is now completed${isTutor(req) ? "" : ` (${newCompletedCount}/${activeTotal} classes)`}!`;
    } else {
      lead.completedClasses = newCompletedCount;
      lead.packageStatus = "active";
      await lead.save({ validateBeforeSave: false });
    }

    // Sync to Odoo (x_attendance_log, crm.lead summary, and Chatter) asynchronously
    syncAttendanceLogToOdoo({ log: attendanceDoc, lead, tutor, postChatter: true }).catch((odooErr) => {
      console.error("[Odoo Attendance Log Sync Error]:", odooErr.message);
    });
    syncLeadAttendanceSummaryToOdoo(lead, {
      cycleNumber: activeCycle,
      totalScheduled: activeTotal,
      completedCount: Math.min(newCompletedCount, activeTotal),
      remainingCount: Math.max(0, activeTotal - newCompletedCount),
      status: cycleCompleted ? "completed" : "active",
      logs: [attendanceDoc],
    }).catch((odooErr) => {
      console.error("[Odoo Lead Summary Sync Error]:", odooErr.message);
    });

    const updatedCard = await formatStudentCard(lead);

    res.json({
      success: true,
      created: !isUpdate,
      updated: isUpdate,
      message: isUpdate
        ? `Attendance record updated successfully.${cycleNotice}`
        : `Attendance recorded successfully.${cycleNotice}`,
      session: {
        sessionNumber: attendanceDoc.sessionNumber,
        status: attendanceDoc.status,
        date: attendanceDoc.date,
      },
      package: {
        ...(isTutor(req) ? {} : {
          totalClasses: updatedCard.totalClasses,
          completedClasses: updatedCard.completedClasses,
          remainingClasses: updatedCard.remainingClasses,
        }),
        packageCycle: updatedCard.currentPackageCycle,
        status: updatedCard.packageStatus,
      },
      attendance: attendanceDoc,
      updatedStudentCard: isTutor(req) ? cardForTutor(updatedCard) : updatedCard,
    });
  } catch (error) {
    console.error("Mark attendance error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
  })
);

// =============================================================
// GET: Comprehensive Attendance History (all cycles)
// =============================================================
router.get("/history/:parentEnquiryId", async (req, res) => {
  try {
    const { parentEnquiryId } = req.params;
    const lead = await ParentEnquiry.findById(parentEnquiryId);
    if (!lead) return res.status(404).json({ message: "Student enquiry not found." });

    const allLogs = await Attendance.find({ parentEnquiryId }).sort({ date: 1, timestamp: 1 });
    const cycles = computeCycleBreakdown(lead, allLogs);

    res.json({
      success: true,
      currentCycle: lead.currentPackageCycle || 1,
      totalClassesPerCycle: lead.totalClasses || 12,
      packageHistory: lead.packageHistory || [],
      cycles,
      allLogs,
    });
  } catch (error) {
    console.error("Fetch history error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// GET: Download CSV Attendance History
// =============================================================
router.get("/download-history/:parentEnquiryId", async (req, res) => {
  try {
    const { parentEnquiryId } = req.params;
    const cycleFilter = req.query.cycle; // 'all' or specific cycle number
    const withClassNo = req.query.view !== "tutor"; // the tutor's file has no class count

    const lead = await ParentEnquiry.findById(parentEnquiryId);
    if (!lead) return res.status(404).json({ message: "Student enquiry not found." });

    const query = { parentEnquiryId };
    if (cycleFilter && cycleFilter !== "all" && !isNaN(Number(cycleFilter))) {
      const cNum = Number(cycleFilter);
      if (cNum === 1) {
        query.$or = [{ packageCycle: 1 }, { packageCycle: { $exists: false } }, { packageCycle: null }];
      } else {
        query.packageCycle = cNum;
      }
    }

    const logs = await Attendance.find(query).sort({ packageCycle: 1, sessionNumber: 1, timestamp: 1 });

    const studentName = lead.wards?.map((w) => w.studentName).join(", ") || "Student";
    const reqId = lead.requirementId || "REQ";

    let csvContent = `Cycle,Month,${withClassNo ? "Class #," : ""}Date,Class Time,Status,Student Name,Teacher,Requirement ID,Topics Covered / Reason\n`;

    logs.forEach((log) => {
      const cycleNumber = log.packageCycle || 1;
      const cycleStr = `Cycle ${cycleNumber}`;
      const monthStr = `Month ${cycleNumber}`;
      const sessionStr = log.sessionNumber || 1;
      const dateStr = log.date || "";
      const timeStr = `"${formatClassTimeRange(log.classStartTime, log.classEndTime)}"`;
      const statusStr = log.status || "";
      const sName = `"${(log.studentName || studentName).replace(/"/g, '""')}"`;
      const tName = `"${(log.tutorName || lead.assignedTutor || "").replace(/"/g, '""')}"`;
      const rId = `"${(log.requirementId || reqId).replace(/"/g, '""')}"`;

      let noteStr = "";
      if (log.status === "Done") {
        noteStr = log.topicsCovered || "";
      } else {
        noteStr = log.missedReason === "Other" ? (log.customReason || "Other") : (log.missedReason || "Missed");
      }
      noteStr = `"${noteStr.replace(/"/g, '""')}"`;

      csvContent += `${cycleStr},${monthStr},${withClassNo ? `${sessionStr},` : ""}${dateStr},${timeStr},${statusStr},${sName},${tName},${rId},${noteStr}\n`;
    });

    const filename = `Attendance_History_${reqId}_${cycleFilter ? `cycle_${cycleFilter}` : "all"}.csv`;

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    return res.status(200).send(csvContent);
  } catch (error) {
    console.error("Download history error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// GET: Attendance logs for a specific student/enquiry
// =============================================================
router.get("/logs/:parentEnquiryId", verifyToken(["admin", "tutor"]), async (req, res) => {
  try {
    const { parentEnquiryId } = req.params;
    const lead = await ParentEnquiry.findById(parentEnquiryId);
    if (!lead) return res.status(404).json({ message: "Student enquiry not found." });
    if (!isOwnTutorId(req, lead.assignedTutorId)) {
      return res.status(403).json({ message: "You can only view your own students." });
    }

    const allLogs = await Attendance.find({ parentEnquiryId }).sort({ date: 1, timestamp: 1 });
    const cycles = computeCycleBreakdown(lead, allLogs);
    const card = await formatStudentCard(lead);

    res.json({
      success: true,
      logs: [...allLogs].reverse(), // newest first
      cycles: isTutor(req) ? cycles.map(cycleForTutor) : cycles,
      card: isTutor(req) ? cardForTutor(card) : card,
    });
  } catch (error) {
    console.error("Fetch attendance logs error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// POST: Parent Login / Search (by phone number) - Normalized & Multi-Enquiry
// =============================================================
router.post("/parent-login", async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      return res.status(400).json({ message: "Phone number is required." });
    }

    // The full number only: a partial one would show another family's records
    const query = parentPhoneQuery(phone);
    if (!query) {
      return res.status(400).json({ message: "Please enter your full 10-digit phone number." });
    }

    const enquiries = await ParentEnquiry.find(query).sort({ createdAt: -1 });

    if (!enquiries.length) {
      return res.status(404).json({ message: "No active student enquiry found for this phone number." });
    }

    // Sort enquiries: active tuitions (with assigned tutor or attendance) prioritized first
    const sortedEnquiries = [...enquiries].sort((a, b) => {
      const aHasTutor = Boolean(a.assignedTutor || a.assignedTutorId);
      const bHasTutor = Boolean(b.assignedTutor || b.assignedTutorId);
      if (aHasTutor && !bHasTutor) return -1;
      if (!aHasTutor && bHasTutor) return 1;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    const tutorIds = [...new Set(sortedEnquiries.map((lead) => lead.assignedTutorId).filter(Boolean).map(String))];
    const tutors = await Tutor.find({ _id: { $in: tutorIds } }).select("photo").lean();
    const tutorPhotos = new Map(tutors.map((t) => [String(t._id), t.photo || ""]));

    // Format cards and retrieve history with cycles
    const results = await Promise.all(
      sortedEnquiries.map(async (lead) => {
        const [allLogs, assignments] = await Promise.all([
          Attendance.find({ parentEnquiryId: lead._id }).sort({ date: 1, timestamp: 1 }),
          Assignment.find({ parentEnquiryId: lead._id }).sort({ givenDate: -1, createdAt: -1 }),
        ]);
        const cycles = computeCycleBreakdown(lead, allLogs);
        const card = await formatStudentCard(lead);
        return {
          card,
          cycles,
          logs: [...allLogs].reverse(),
          assignments,
          parentName: lead.parentName || "",
          tutorPhoto: tutorPhotos.get(String(lead.assignedTutorId)) || "",
        };
      })
    );

    // Lets the parent add their child's photo; covers only enquiries made with this number
    const token = jwt.sign(
      { role: "parent", phone: String(phone).replace(/\D/g, "").slice(-10) },
      process.env.JWT_SECRET || "secretkey",
      { expiresIn: "12h" }
    );

    res.json({ success: true, results, token });
  } catch (error) {
    console.error("Parent login error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// GET: Tutor hours for payroll (Admin only)
// GET /api/attendance/tutor-hours?from=2026-10-01&to=2026-10-31
// =============================================================
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

router.get("/tutor-hours", verifyToken(["admin"]), async (req, res) => {
  try {
    const { from, to } = req.query;
    if (!DATE_RE.test(from || "") || !DATE_RE.test(to || "")) {
      return res.status(400).json({ success: false, message: "Select a From and To date." });
    }
    if (from > to) {
      return res.status(400).json({ success: false, message: "The From date must be on or before the To date." });
    }

    const logs = await Attendance.find({ status: "Done", date: { $gte: from, $lte: to } })
      .select("parentEnquiryId tutorId tutorName studentName requirementId status date classStartTime classEndTime durationMinutes")
      .lean();

    const leadIds = [...new Set(logs.map((l) => String(l.parentEnquiryId)))];
    const leads = await ParentEnquiry.find({ _id: { $in: leadIds } })
      .select("wards requirementId hoursPerDay classDuration startTime endTime classTimingSlot")
      .lean();
    const leadsById = new Map(
      leads.map((lead) => [
        String(lead._id),
        {
          studentName: lead.wards?.map((w) => w.studentName).filter(Boolean).join(", ") || "",
          requirementId: lead.requirementId || "",
          plannedMinutes: plannedClassMinutes(lead),
        },
      ])
    );

    res.json({ success: true, from, to, ...summarizeTutorHours(logs, leadsById) });
  } catch (err) {
    console.error("Tutor hours report error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// =============================================================
// GET: Admin Alerts (Self-healing list of notifications)
// =============================================================
router.get("/admin-alerts", verifyToken(["admin"]), async (req, res) => {
  try {
    const alerts = [];

    // Both alert queries are independent, so run them at the same time
    const [missedAggregation, activeLeads] = await Promise.all([
      // Condition 1: If a teacher has missed more than two classes in total
      Attendance.aggregate([
        { $match: { status: "Missed" } },
        {
          $group: {
            _id: { tutorId: "$tutorId", tutorName: "$tutorName" },
            missedCount: { $sum: 1 },
          },
        },
        { $match: { missedCount: { $gt: 2 } } },
      ]),
      // Condition 2: a month's fee is payable, because its billing date has come
      ParentEnquiry.find({
        status: {
          $in: [
            "New Lead",
            "Fees Finalized",
            "Demo Scheduled",
            "Feedback Pending",
            "Enrolled",
            "Won",
          ],
        },
        assignedTutorId: { $ne: null },
      })
        .select("_id requirementId wards assignedTutorId tutorAssignedAt billingOverride")
        .lean(),
    ]);

    missedAggregation.forEach((item) => {
      alerts.push({
        id: `missed-${item._id.tutorId}`,
        type: "missed_classes",
        message: `Teacher ${item._id.tutorName} has missed more than two classes (${item.missedCount} missed).`,
        tutorId: item._id.tutorId,
        tutorName: item._id.tutorName,
        count: item.missedCount,
        severity: "high",
      });
    });

    const classLogs = await Attendance.find({ parentEnquiryId: { $in: activeLeads.map((l) => l._id) } })
      .select("parentEnquiryId date status")
      .lean();
    const logsByLead = new Map();
    for (const log of classLogs) {
      const key = String(log.parentEnquiryId);
      if (!logsByLead.has(key)) logsByLead.set(key, []);
      logsByLead.get(key).push(log);
    }

    activeLeads.forEach((lead) => {
      // The month just billed stays here until the next billing date
      const billed = billingCycleOf(lead, logsByLead.get(String(lead._id)) || [])?.previous;
      if (!billed || billed.done === 0) return;
      const student = lead.wards?.map((w) => w.studentName).join(", ") || "Unknown Student";
      alerts.push({
        id: `payment-${lead._id}-${billed.nextBillingDate}`, // dismissing one month's leaves the next one's to come
        type: "payment_reminder",
        message: `Requirement ${lead.requirementId || "REQ-N/A"} (${student}): the tuition fee became payable on ${formatDateRange(billed.nextBillingDate).replace("From ", "")}. ${billed.done} ${billed.done === 1 ? "class was" : "classes were"} done in that billing month (from ${formatDateRange(billed.startDate).replace("From ", "")}).`,
        parentEnquiryId: lead._id,
        requirementId: lead.requirementId,
        completed: billed.done,
        severity: "medium",
      });
    });

    res.json({ success: true, alerts });
  } catch (error) {
    console.error("Fetch admin alerts error:", error);
    res.status(500).json({ message: error.message });
  }
});

// =============================================================
// PUT: Update tuition details, change the cycle or the billing date (Admin only)
// =============================================================
router.put("/update-tuition/:id", verifyToken(["admin"]), (req, res) =>
  // One at a time with attendance marking, so a cycle is never closed twice
  withStudentLock(String(req.params.id), async () => {
  try {
    const { classDuration, totalClasses, classSchedule, completedClasses, startNewCycle, nextBillingDate } = req.body;
    const lead = await ParentEnquiry.findById(req.params.id);
    if (!lead) return res.status(404).json({ message: "Student enquiry not found." });

    // Nothing is saved unless both the date and the cycle are allowed
    if (nextBillingDate) {
      const logs = await Attendance.find({ parentEnquiryId: lead._id });
      const problem = moveBillingDate(lead, logs, nextBillingDate);
      if (problem) return res.status(400).json({ message: problem });
    }

    const before = lead.currentPackageCycle || 1;
    // startNewCycle: sent by admin pages opened before the month could be chosen
    const cycle = req.body.cycle !== undefined ? Number(req.body.cycle) : before + (startNewCycle ? 1 : 0);
    if (cycle !== before) {
      const problem = await moveToCycle(lead, cycle);
      if (problem) return res.status(400).json({ message: problem });
      // A new month can have its own number of classes; an earlier one keeps what it had
      if (cycle > before && totalClasses !== undefined && totalClasses > 0) {
        lead.totalClasses = totalClasses;
      }
      if (classDuration !== undefined) lead.classDuration = classDuration;
      if (classSchedule !== undefined) lead.classSchedule = classSchedule;
    } else {
      if (classDuration !== undefined) lead.classDuration = classDuration;
      if (totalClasses !== undefined && totalClasses > 0) lead.totalClasses = totalClasses;
      if (classSchedule !== undefined) lead.classSchedule = classSchedule;
      if (completedClasses !== undefined) {
        lead.completedClasses = completedClasses;
        lead.packageStatus = completedClasses >= (lead.totalClasses || 12) ? "completed" : "active";
      }
    }

    await lead.save({ validateBeforeSave: false });

    // Sync to Odoo
    syncLeadAttendanceSummaryToOdoo(lead).catch((odooErr) => {
      console.error("[Odoo sync error during manual update]:", odooErr.message);
    });

    const card = await formatStudentCard(lead);
    res.json({ success: true, studentCard: card });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
}));

// =============================================================
// DELETE: Delete an attendance log (Admin only)
// =============================================================
router.delete("/log/:logId", verifyToken(["admin"]), async (req, res) => {
  try {
    const log = await Attendance.findById(req.params.logId);
    if (!log) return res.status(404).json({ message: "Log not found." });

    const parentEnquiryId = log.parentEnquiryId;
    const logCycle = log.packageCycle || 1;
    const odooAttId = log.odooAttendanceId;

    await Attendance.findByIdAndDelete(req.params.logId);

    // If synced to Odoo, delete from Odoo x_attendance_log
    if (odooAttId) {
      deleteOdooAttendanceLog(odooAttId).catch((odooErr) => {
        console.error("[Odoo Delete Log Error]:", odooErr.message);
      });
    }

    // Recalculate Completed Classes count
    const lead = await ParentEnquiry.findById(parentEnquiryId);
    if (lead) {
      const activeCycle = lead.currentPackageCycle || 1;
      if (logCycle === activeCycle) {
        const completedCount = await Attendance.countDocuments({
          parentEnquiryId,
          ...cycleFilterFor(activeCycle),
          status: "Done",
        });
        lead.completedClasses = Math.min(lead.totalClasses || 12, completedCount);
        lead.packageStatus = lead.completedClasses >= (lead.totalClasses || 12) ? "completed" : "active";
        await lead.save({ validateBeforeSave: false });

        syncLeadAttendanceSummaryToOdoo(lead).catch((odooErr) => {
          console.error("[Odoo Sync Error after delete log]:", odooErr.message);
        });
      } else if (logCycle < activeCycle) {
        const past = await refreshPastCycleCount(lead, logCycle);
        if (past.changed) await lead.save({ validateBeforeSave: false });
      }
    }

    res.json({ success: true, message: "Attendance log deleted." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

// =============================================================
// PUT: Update an attendance log (Admin only)
// =============================================================
router.put("/log/:logId", verifyToken(["admin"]), async (req, res) => {
  try {
    const { status, date, topicsCovered, missedReason, customReason, classStartTime, classEndTime } = req.body;
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: "Date must be in YYYY-MM-DD format." });
    }
    if (date && date > todayIST()) {
      return res.status(400).json({ message: "Attendance can't be dated in the future." });
    }

    const log = await Attendance.findById(req.params.logId);
    if (!log) return res.status(404).json({ message: "Log not found." });

    // Class time: unchanged unless sent; both empty clears it
    if (classStartTime !== undefined || classEndTime !== undefined) {
      const classTime = parseClassTime(classStartTime, classEndTime);
      if (!classTime.ok) return res.status(400).json({ message: classTime.message });
      log.classStartTime = classTime.provided ? classTime.start : "";
      log.classEndTime = classTime.provided ? classTime.end : "";
      log.durationMinutes = classTime.provided ? classMinutes(classTime.start, classTime.end) : null;
    }

    if (status) log.status = status;
    if (date) log.date = date;
    if (status === "Done") {
      log.topicsCovered = topicsCovered || "";
      log.missedReason = "";
      log.customReason = "";
    } else if (status === "Missed") {
      log.topicsCovered = "";
      log.missedReason = missedReason || "";
      log.customReason = customReason || "";
    }

    if (!log.externalAttendanceId) {
      log.externalAttendanceId = `ATT-${log._id}`;
    }

    const parentEnquiryId = log.parentEnquiryId;
    const lead = await ParentEnquiry.findById(parentEnquiryId);
    if (!log.websiteStudentId && lead?.websiteStudentId) {
      log.websiteStudentId = lead.websiteStudentId;
    }

    await log.save();

    // Sync updated log to Odoo Community asynchronously (non-blocking)
    syncAttendanceLogToOdoo({ log, lead, tutor: null, postChatter: true }).catch((odooErr) => {
      console.error("[Odoo Sync Error after update log]:", odooErr.message);
    });

    if (lead) {
      const activeCycle = lead.currentPackageCycle || 1;
      const logCycle = log.packageCycle || 1;
      if (logCycle === activeCycle) {
        const cycleFilter = activeCycle === 1
          ? {
              parentEnquiryId,
              status: "Done",
              $or: [{ packageCycle: 1 }, { packageCycle: { $exists: false } }, { packageCycle: null }]
            }
          : { parentEnquiryId, packageCycle: activeCycle, status: "Done" };
        const completedCount = await Attendance.countDocuments(cycleFilter);
        lead.completedClasses = completedCount;
        lead.packageStatus = lead.completedClasses >= (lead.totalClasses || 12) ? "completed" : "active";
        await lead.save({ validateBeforeSave: false });

        syncLeadAttendanceSummaryToOdoo(lead).catch((odooErr) => {
          console.error("[Odoo Lead Summary Sync Error after log edit]:", odooErr.message);
        });
      } else if (logCycle < activeCycle) {
        const past = await refreshPastCycleCount(lead, logCycle);
        if (past.changed) await lead.save({ validateBeforeSave: false });
      }
    }

    res.json({ success: true, log });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

// =============================================================
// POST: Batch Sync all Attendance & Leads to Odoo (Admin only)
// =============================================================
router.post("/sync-all-to-odoo", verifyToken(["admin"]), async (req, res) => {
  try {
    const leads = await ParentEnquiry.find({
      status: { $nin: ["Lost", "Rejected", "Demo Cancelled", "Cancelled"] },
    });

    let totalSyncedLogs = 0;
    let totalSyncedLeads = 0;
    let failedCount = 0;

    for (const lead of leads) {
      try {
        const allLogs = await Attendance.find({ parentEnquiryId: lead._id }).sort({ date: 1, sessionNumber: 1 });
        const cycles = computeCycleBreakdown(lead, allLogs);
        const activeCycle = lead.currentPackageCycle || 1;
        const activeCycleData = cycles.find((c) => c.cycleNumber === activeCycle) || cycles[cycles.length - 1];

        // 1. Sync lead summary
        const summaryOk = await syncLeadAttendanceSummaryToOdoo(lead, activeCycleData);
        if (summaryOk) totalSyncedLeads++;

        // 2. Sync individual logs (postChatter: false during bulk to prevent flood, logs are preserved in x_attendance_log)
        for (const log of allLogs) {
          try {
            const syncRes = await syncAttendanceLogToOdoo({ log, lead, tutor: null, postChatter: false });
            if (syncRes && syncRes.success) {
              totalSyncedLogs++;
            } else {
              failedCount++;
            }
          } catch (e) {
            failedCount++;
          }
        }
      } catch (leadErr) {
        console.error(`[Batch Sync Error for lead ${lead._id}]:`, leadErr.message);
        failedCount++;
      }
    }

    res.json({
      success: true,
      message: `Batch sync complete: ${totalSyncedLeads} student leads and ${totalSyncedLogs} attendance logs synced to Odoo.`,
      stats: {
        syncedLeads: totalSyncedLeads,
        syncedLogs: totalSyncedLogs,
        failedCount,
      },
    });
  } catch (err) {
    console.error("Batch sync to Odoo failed:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// =============================================================
// POST: Sync single Lead & all its logs to Odoo (Admin only)
// =============================================================
router.post("/sync-lead-to-odoo/:leadId", verifyToken(["admin"]), async (req, res) => {
  try {
    const lead = await ParentEnquiry.findById(req.params.leadId);
    if (!lead) return res.status(404).json({ success: false, message: "Student enquiry not found." });

    const allLogs = await Attendance.find({ parentEnquiryId: lead._id }).sort({ date: 1, sessionNumber: 1 });
    const cycles = computeCycleBreakdown(lead, allLogs);
    const activeCycle = lead.currentPackageCycle || 1;
    const activeCycleData = cycles.find((c) => c.cycleNumber === activeCycle) || cycles[cycles.length - 1];

    // Sync summary
    await syncLeadAttendanceSummaryToOdoo(lead, activeCycleData);

    // Sync all logs
    let syncedLogs = 0;
    for (const log of allLogs) {
      await syncAttendanceLogToOdoo({ log, lead, tutor: null, postChatter: false });
      syncedLogs++;
    }

    res.json({
      success: true,
      message: `Synced ${lead.wards?.[0]?.studentName || lead.parentName} to Odoo with ${syncedLogs} attendance log(s).`,
      odooLeadId: lead.odooLeadId,
      syncedLogs,
    });
  } catch (err) {
    console.error("Single lead sync to Odoo failed:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// =============================================================
// POST: Retry sync single attendance log to Odoo Community
// POST /api/attendance/retry-sync/:logId
// =============================================================
router.post("/retry-sync/:logId", verifyToken(["admin"]), async (req, res) => {
  try {
    const log = await Attendance.findById(req.params.logId);
    if (!log) return res.status(404).json({ success: false, message: "Attendance log not found." });

    const lead = await ParentEnquiry.findById(log.parentEnquiryId);
    const tutor = log.tutorId ? await Tutor.findById(log.tutorId) : null;

    const result = await syncAttendanceLogToOdoo({ log, lead, tutor });

    res.json({
      success: result.success,
      externalAttendanceId: result.externalAttendanceId,
      websiteStudentId: result.websiteStudentId,
      odooSyncStatus: log.odooSyncStatus,
      odooAttendanceId: log.odooAttendanceId,
      error: result.error,
    });
  } catch (err) {
    const cleanError = err.message.replace(/Bearer\s+[A-Za-z0-9_\-\.]+/gi, "Bearer [MASKED]");
    res.status(500).json({ success: false, message: cleanError });
  }
});

export default router;
