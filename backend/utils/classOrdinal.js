/**
 * A class as the WhatsApp messages show it: "8" → "8th", "1" → "1st",
 * "12" → "12th". Also reads "Class 8" / "Grade 8", and the older combined
 * "1-5" value as "1st–5th". Anything that is not a class number ("Degree
 * Courses", "PUC") comes back as it was; empty stays empty.
 */
export function ordinal(n) {
  const rem100 = n % 100;
  if (rem100 >= 11 && rem100 <= 13) return `${n}th`;
  return `${n}${{ 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th"}`;
}

export function classOrdinal(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  const bare = raw.replace(/^(class|grade|std\.?|standard)\s*/i, "");
  const range = bare.match(/^(\d{1,2})\s*(?:-|–|to)\s*(\d{1,2})$/i);
  if (range) return `${ordinal(Number(range[1]))}–${ordinal(Number(range[2]))}`;
  if (/^\d{1,2}$/.test(bare)) return ordinal(Number(bare));
  return raw;
}
