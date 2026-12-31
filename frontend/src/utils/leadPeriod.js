// The "Lead stages" period on the admin dashboard, kept as one string:
//   "week" (from Monday), "month", "year", "all"
//   "2026-08"                  one month, picked in the calendar
//   "2026-08-01..2026-08-15"   own dates, both days counted
export const STAGE_PERIODS = [
  { key: "week", label: "This week" },
  { key: "month", label: "This month" },
  { key: "year", label: "This year" },
  { key: "all", label: "All time" },
];
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const pad = (n) => String(n).padStart(2, "0");
export const monthKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
export const dayKey = (date) => `${monthKey(date)}-${pad(date.getDate())}`;
export const isMonth = (period) => /^\d{4}-\d{2}$/.test(period);
export const isRange = (period) => period.includes("..");
export const isPicked = (period) => isMonth(period) || isRange(period);
/** Own dates, in either order. */
export const rangeOf = (a, b) => (a <= b ? `${a}..${b}` : `${b}..${a}`);

const day = (text, add = 0) => {
  const [y, m, d] = text.split("-").map(Number);
  return new Date(y, m - 1, d + add);
};

/** { from, to }: from is counted, to is not. Null means no limit on that side. */
export function periodRange(period, now = new Date()) {
  if (isRange(period)) {
    const [a, b] = period.split("..");
    return { from: day(a), to: day(b, 1) };
  }
  if (isMonth(period)) {
    const [y, m] = period.split("-").map(Number);
    return { from: new Date(y, m - 1, 1), to: new Date(y, m, 1) };
  }
  const y = now.getFullYear();
  const m = now.getMonth();
  if (period === "week") return { from: new Date(y, m, now.getDate() - ((now.getDay() + 6) % 7)), to: null };
  if (period === "month") return { from: new Date(y, m, 1), to: null };
  if (period === "year") return { from: new Date(y, 0, 1), to: null };
  return { from: null, to: null };
}

export function inPeriod(date, { from, to }) {
  if (!from && !to) return true;
  if (!date) return false;
  const d = new Date(date);
  return (!from || d >= from) && (!to || d < to);
}

/** "Aug 2026", "1 Aug – 15 Aug 2026", or the button's own label. */
export function periodLabel(period) {
  if (isMonth(period)) {
    const [y, m] = period.split("-").map(Number);
    return `${MONTHS[m - 1]} ${y}`;
  }
  if (isRange(period)) {
    const [a, b] = period.split("..").map((x) => day(x));
    const short = (d, year) => `${d.getDate()} ${MONTHS[d.getMonth()]}${year ? ` ${d.getFullYear()}` : ""}`;
    return a.getTime() === b.getTime() ? short(a, true) : `${short(a, a.getFullYear() !== b.getFullYear())} – ${short(b, true)}`;
  }
  return STAGE_PERIODS.find((p) => p.key === period)?.label || "";
}
