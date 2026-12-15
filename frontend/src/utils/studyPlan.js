// Dates for the Study Tips and Exam Preparation pages: revision days for a chapter,
// and a day-by-day plan up to an exam. Days are plain "YYYY-MM-DD" strings counted in
// UTC, so a time zone can never move a date.
const DAY = 24 * 60 * 60 * 1000;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const toDayNumber = (iso) => {
  const [year, month, day] = String(iso).split("-").map(Number);
  return Math.round(Date.UTC(year, month - 1, day) / DAY);
};
export const toIso = (dayNumber) => new Date(dayNumber * DAY).toISOString().slice(0, 10);
export const addDays = (iso, days) => toIso(toDayNumber(iso) + days);
export const daysBetween = (from, to) => toDayNumber(to) - toDayNumber(from);
export const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value || "") && toIso(toDayNumber(value)) === value;

// Today where the visitor is
export function todayIso(now = new Date()) {
  const two = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

// "Wed, 17 Feb" or "17 Feb 2027"
export function formatDay(iso, { weekday = true, year = false } = {}) {
  const date = new Date(toDayNumber(iso) * DAY);
  const text = `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}${year ? ` ${date.getUTCFullYear()}` : ""}`;
  return weekday ? `${WEEKDAYS[date.getUTCDay()]}, ${text}` : text;
}

// A chapter studied today is looked at again after these many days
export const REVISION_GAPS = [1, 3, 7, 21];
export const revisionDates = (studiedOn) => REVISION_GAPS.map((gap) => ({ gap, date: addDays(studiedOn, gap) }));

const clamp = (value, low, high) => Math.min(Math.max(value, low), Math.max(low, high));

// Splits the days before an exam: finish the chapters, revise, full papers, last day.
// chapters: how many are still left to study for this subject.
export function examPlan({ today, exam, chapters = 0 }) {
  const daysLeft = daysBetween(today, exam);
  if (daysLeft < 0) return { daysLeft, status: "past", phases: [] };
  if (daysLeft === 0) return { daysLeft, status: "today", phases: [] };

  const left = Math.max(0, Math.floor(Number(chapters) || 0));
  const working = daysLeft - 1; // the day before the exam is kept light
  let finish = 0;
  let papers = 0;
  if (working > 3) {
    papers = Math.max(2, Math.round(working * 0.25));
    if (left) finish = clamp(Math.round(working * 0.5), Math.min(left, 2), Math.min(left * 3, working - papers - 1));
  }
  const revise = working - finish - papers;

  const phases = [];
  let start = today;
  const add = (id, days, extra = {}) => {
    if (days <= 0) return;
    phases.push({ id, days, from: start, to: addDays(start, days - 1), ...extra });
    start = addDays(start, days);
  };
  add("finish", finish, { chaptersADay: finish ? Math.ceil(left / finish) : 0, daysAChapter: left ? Math.floor(finish / left) : 0, rushed: left > finish * 2 });
  add("revise", revise);
  add("papers", papers, { papers: clamp(Math.floor(papers / 2), 1, 8) });
  add("light", 1);
  return { daysLeft, status: "ahead", phases };
}
