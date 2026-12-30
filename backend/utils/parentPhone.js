// The parent's phone and WhatsApp number. Same rule as frontend/src/utils/parentPhone.js.

/**
 * An Indian mobile number has exactly 10 digits and starts with 6, 7, 8 or 9; +91, 91 or 0
 * may come before it. A number with another country's code (+971 …) needs 8 to 15 digits.
 */
export function isParentPhone(value) {
  const typed = String(value ?? "").trim();
  if (!/^\+?[\d\s()-]+$/.test(typed)) return false;
  const digits = typed.replace(/\D/g, "");
  if (typed.startsWith("+") && !digits.startsWith("91")) return digits.length >= 8 && digits.length <= 15;
  return /^(91|0)?[6-9]\d{9}$/.test(digits);
}
