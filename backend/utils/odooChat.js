/**
 * One parent's WhatsApp conversation, as Odoo holds it (whatsapp.message), for
 * Panel 2's Chats page. Read-only: nothing here sends or changes anything.
 *
 * Odoo keeps each message's text as HTML (templates are rendered, inbound text
 * is escaped). It is turned into plain text here, with bold kept as *bold*
 * (WhatsApp's own mark), so the page can escape it and never inject HTML.
 */

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function entity(match, name) {
  if (name[0] !== "#") return ENTITIES[name.toLowerCase()] ?? match;
  const code = name[1] === "x" || name[1] === "X" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
  try {
    return Number.isFinite(code) ? String.fromCodePoint(code) : match;
  } catch {
    return match;
  }
}

/** Odoo's HTML body as WhatsApp-style text: line breaks kept, bold as *x*. */
export function bodyToText(html) {
  return String(html || "")
    .replace(/\r/g, "")
    .replace(/<\s*br\s*\/?\s*>/gi, "\n")
    .replace(/<\/\s*(p|div|li|h[1-6]|tr)\s*>/gi, "\n")
    .replace(/<\s*li\b[^>]*>/gi, "• ")
    .replace(/<\s*(b|strong)\b[^>]*>([\s\S]*?)<\/\s*\1\s*>/gi, (m, tag, inner) => {
      const text = inner.replace(/<[^>]+>/g, "").trim();
      return text ? `*${text}*` : "";
    })
    .replace(/<[^>]+>/g, "")
    .replace(/&(#\d+|#x[\da-f]+|[a-z]+);/gi, entity)
    .replace(/[ \t ]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** The last ten digits, which is how Odoo's mobile_number is matched. */
export function phoneKey(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : "";
}

// Odoo stores times in UTC without a zone ("2026-12-03 13:56:55").
const odooTime = (s) => (s ? new Date(String(s).replace(" ", "T") + "Z").toISOString() : null);

export function toChatMessage(r) {
  return {
    id: r.id,
    dir: r.message_type === "inbound" ? "in" : "out",
    text: bodyToText(r.body),
    state: r.state || "",
    at: odooTime(r.create_date),
    template: Array.isArray(r.wa_template_id) ? String(r.wa_template_id[1] || "") : "",
    failure: r.failure_reason || "",
  };
}

export const CHAT_FIELDS = ["body", "message_type", "state", "create_date", "wa_template_id", "failure_reason"];

/**
 * The newest `limit` messages to and from this number, oldest first.
 * `call` is callOdooMethod (passed in so tests need no Odoo).
 */
export async function readChat(phone, { uid, call, limit = 200 }) {
  const key = phoneKey(phone);
  if (!key) return [];
  const rows = await call(uid, "whatsapp.message", "search_read",
    [[["mobile_number", "like", key]]], { fields: CHAT_FIELDS, order: "id desc", limit });
  return rows.reverse().map(toChatMessage);
}
