/**
 * What the Re-Confirmation template (re_confirmation_v2, reworded 14 Dec 2026)
 * says to the parent. Used by the real send (pipelineStages.js) and by Panel
 * 2's test send (testSends.js), so both always carry the same values.
 *
 *   Hi *Mr./Ms. {{1}}!, *Thanks for sharing *{{10}}'s* tutor preferences …
 *   Grade(s) {{2}} · Subject(s) {{3}} · Monthly Fees ₹{{9}} · Sessions {{7}}
 *   Tutor Gender {{5}} · Class Timing {{6}} · Plan {{8}} · Location {{4}}
 *
 * All ten are filled here, so in Odoo all ten must be "Free Text". With ten or
 * more variables, one filled from an Odoo field puts every value on the wrong
 * line (it reached a parent on 5 Dec 2026), so whatsappService.js refuses to
 * send the template while any of them is an Odoo field.
 */
import { classOrdinal } from "./classOrdinal.js";

/** What the parent should read, rather than the id stored on the enquiry. */
const PLAN_NAMES = {
  foundation: "Foundation Plan",
  advance: "Advance Growth Plan",
  elite: "Elite Mentor Plan",
};

const DAY_WORDS = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven"];

/** "Five (5) Days a week, 1.5 Hr each" from the enquiry's numbers: days in words and in figures. */
export function sessionsLine(daysPerWeek, hoursPerDay) {
  const n = Number(daysPerWeek);
  const word = Number.isInteger(n) ? DAY_WORDS[n] : "";
  const days = n > 0 ? `${word ? `${word} (${n})` : n} ${n === 1 ? "Day" : "Days"} a week` : "";
  const hours = Number(hoursPerDay) > 0 ? `${Number(hoursPerDay)} Hr each` : "";
  return [days, hours].filter(Boolean).join(", ") || "—";
}

const unique = (list) => [...new Set(list.map((v) => String(v ?? "").trim()).filter(Boolean))];

/** "Aarav", "Aarav & Diya", "Aarav, Diya & Kabir" */
const namesOf = (names) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} & ${names.at(-1)}` : names[0] || "");

/**
 * "4:30 PM – 6:00 PM". preferredTime is mostly a plan summary ("3 Days • 1 Hr
 * (ADVANCE)"), which went out as the class timing until 14 Dec 2026, so it is
 * used only for an older enquiry that has no slot and wrote a real time there.
 */
function classTiming(lead) {
  if (lead.classTimingSlot) return String(lead.classTimingSlot);
  const written = String(lead.preferredTime || "");
  return written && !written.includes("•") ? written : "—";
}

/** The template's ten values, and the same message as plain text (for previews). */
export function buildReconfirmation(lead) {
  // Every child on the enquiry: the template says Grade(s) and Subject(s)
  const wards = lead?.wards?.length ? lead.wards : [{}];
  const subjects = unique(wards.flatMap((w) => (Array.isArray(w.subjectsNeeded) ? w.subjectsNeeded : [w.subjectsNeeded])));
  const v = {
    "{{1}}": String(lead.parentName || "").trim() || "Parent",
    "{{2}}": unique(wards.map((w) => [classOrdinal(w.classGrade), w.curriculum].filter(Boolean).join(" "))).join(", ") || "—",
    "{{3}}": subjects.join(", ") || "—",
    "{{4}}": [lead.area, lead.city].filter(Boolean).join(", ") || "—",
    "{{5}}": lead.preferredGender || "No Preference",
    "{{6}}": classTiming(lead),
    "{{7}}": sessionsLine(lead.daysPerWeek, lead.hoursPerDay),
    "{{8}}": PLAN_NAMES[lead.planType] || lead.planType || "—",
    "{{9}}": lead.monthlyFees != null && lead.monthlyFees !== "" ? String(lead.monthlyFees) : "—",
    "{{10}}": namesOf(unique(wards.map((w) => w.studentName))) || "your child",
  };

  const messageBody =
    `Hi *Mr./Ms. ${v["{{1}}"]}!*, Thanks for sharing *${v["{{10}}"]}'s* tutor preferences with *Saraswati Tutorials*.\n\n` +
    `Before we _start shortlisting background-verified tutors_ for you, please take a quick look at your summary:\n\n` +
    `*• Grade(s): ${v["{{2}}"]}*\n` +
    `*• Subject(s): ${v["{{3}}"]}*\n\n` +
    `*• Monthly Fees: ₹${v["{{9}}"]}*\n` +
    `*• Sessions: ${v["{{7}}"]}*\n` +
    `*• Tutor Gender: ${v["{{5}}"]}*\n` +
    `*• Class Timing: ${v["{{6}}"]}*\n` +
    `*• Plan: ${v["{{8}}"]}*\n` +
    `*• Location: ${v["{{4}}"]}*\n\n` +
    `Reply *YES* if this looks spot-on, or share any quick changes—and we'll get right to finding the right match! 📚✨`;

  return { templateVars: v, messageBody };
}
