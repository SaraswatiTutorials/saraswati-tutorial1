/**
 * Names and phone numbers out of an Excel (.xlsx) or CSV file, for Panel 2's
 * "Tutor verification" page.
 *
 * An .xlsx is a zip of XML files. Only the first sheet's cell values are
 * needed, so it is read here with Node's own zlib rather than a package.
 */
import zlib from "node:zlib";
import { cleanNumber } from "./testSends.js";

export const MAX_ROWS = 5000;
const MAX_UNZIPPED = 60 * 1024 * 1024; // one file inside the zip; stops a "zip bomb"

/** Thrown for a file we cannot use; the message is shown to the person. */
export class FileError extends Error {}

/* ── The zip ─────────────────────────────────────────────────────────────── */

/** name → Buffer reader for every file in a zip. */
function unzip(buf) {
  // The "end of central directory" record is in the last 64 KB
  let end = -1;
  for (let i = buf.length - 22; i >= 0 && i >= buf.length - 22 - 0xffff; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { end = i; break; }
  }
  if (end < 0) throw new FileError("This Excel file is damaged. Open it in Excel, save it again and try once more.");
  const files = new Map();
  let at = buf.readUInt32LE(end + 16);
  for (let n = buf.readUInt16LE(end + 10); n > 0; n--) {
    if (buf.readUInt32LE(at) !== 0x02014b50) throw new FileError("This Excel file is damaged. Open it in Excel, save it again and try once more.");
    const method = buf.readUInt16LE(at + 10);
    const size = buf.readUInt32LE(at + 20);
    const nameLen = buf.readUInt16LE(at + 28);
    const local = buf.readUInt32LE(at + 42);
    const name = buf.toString("utf8", at + 46, at + 46 + nameLen).replace(/\\/g, "/").replace(/^\//, "");
    files.set(name, () => {
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      const data = buf.subarray(start, start + size);
      if (method === 0) return data;
      if (method === 8) return zlib.inflateRawSync(data, { maxOutputLength: MAX_UNZIPPED });
      throw new FileError("This Excel file is packed in a way that cannot be read. Save it again as .xlsx.");
    });
    at += 46 + nameLen + buf.readUInt16LE(at + 30) + buf.readUInt16LE(at + 32);
  }
  return files;
}

/* ── The sheet ───────────────────────────────────────────────────────────── */

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const unescapeXml = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (ENTITIES[e]) return ENTITIES[e];
  const code = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : e[0] === "#" ? Number(e.slice(1)) : NaN;
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m;
});
/** The words of a shared or inline string: every <t>, without the phonetic guides (<rPh>). */
const textOf = (xml) => unescapeXml([...xml.replace(/<(?:\w+:)?rPh\b[\s\S]*?<\/(?:\w+:)?rPh>/g, "")
  .matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g)].map((m) => m[1]).join(""));
const attr = (tag, name) => unescapeXml((new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(tag) || [])[1] || "");

/** "C12" → 2 */
const columnOf = (ref) => [...(/^[A-Z]+/.exec(ref) || [""])[0]].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;

function firstSheet(files) {
  const read = (name) => (files.has(name) ? files.get(name)().toString("utf8") : "");
  const sheet = /<(?:\w+:)?sheet\s([^>]*)>/.exec(read("xl/workbook.xml"));
  const id = sheet && attr(sheet[1], "(?:\\w+:)?id");
  const rel = id && [...read("xl/_rels/workbook.xml.rels").matchAll(/<(?:\w+:)?Relationship\s([^>]*)>/g)].find((m) => attr(m[1], "Id") === id);
  const target = rel ? attr(rel[1], "Target") : "";
  const path = target ? (target[0] === "/" ? target.slice(1) : `xl/${target}`) : "xl/worksheets/sheet1.xml";
  const xml = read(path) || read("xl/worksheets/sheet1.xml");
  if (!xml) throw new FileError("No sheet was found in this Excel file.");
  return xml;
}

function readXlsx(buf) {
  const files = unzip(buf);
  const xml = firstSheet(files);
  const shared = files.has("xl/sharedStrings.xml")
    ? [...files.get("xl/sharedStrings.xml")().toString("utf8").matchAll(/<(?:\w+:)?si(?:\s[^>]*)?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?si>)/g)].map((m) => textOf(m[1] || ""))
    : [];
  const rows = [];
  for (const r of xml.matchAll(/<(?:\w+:)?row(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?row>)/g)) {
    const cells = [];
    let col = -1;
    for (const c of (r[2] || "").matchAll(/<(?:\w+:)?c(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)) {
      const ref = attr(c[1] || "", "r");
      col = ref ? columnOf(ref) : col + 1;
      if (col > 200) continue;
      const type = attr(c[1] || "", "t");
      const body = c[2] || "";
      const v = unescapeXml((/<(?:\w+:)?v(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?v>/.exec(body) || [])[1] || "");
      if (type === "s") cells[col] = shared[Number(v)] ?? "";
      else if (type === "inlineStr") cells[col] = textOf(body);
      else if (type === "e") cells[col] = "";
      // A phone number typed as a number may be kept as 9.1987654321E+11
      else cells[col] = !type && /e/i.test(v) && Number.isSafeInteger(Number(v)) ? String(Number(v)) : v;
    }
    rows.push({ row: Number(attr(r[1] || "", "r")) || (rows.at(-1)?.row || 0) + 1, cells: Array.from(cells, (x) => String(x ?? "").trim()) });
    if (rows.length > MAX_ROWS + 20) break;
  }
  return rows;
}

function readCsv(text) {
  const t = text.replace(/^\uFEFF/, "");
  const firstLine = t.split(/\r?\n/, 1)[0];
  const sep = [",", ";", "\t"].sort((a, b) => firstLine.split(b).length - firstLine.split(a).length)[0];
  const rows = [];
  let cells = [], cur = "", quoted = false;
  const endRow = () => { cells.push(cur.trim()); rows.push({ row: rows.length + 1, cells }); cells = []; cur = ""; };
  for (let i = 0; i < t.length && rows.length <= MAX_ROWS + 20; i++) {
    const ch = t[i];
    if (quoted) {
      if (ch === '"' && t[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') quoted = false; else cur += ch;
    } else if (ch === '"' && !cur.trim()) { quoted = true; cur = ""; }
    else if (ch === sep) { cells.push(cur.trim()); cur = ""; }
    else if (ch === "\n") endRow();
    else if (ch !== "\r") cur += ch;
  }
  if (cur || cells.length) endRow();
  return rows;
}

/** [{ row, cells: [text, …] }] of the first sheet. */
export function readRows(buf) {
  if (!Buffer.isBuffer(buf) || !buf.length) throw new FileError("The file is empty.");
  if (buf.length > 4 && buf.readUInt32BE(0) === 0xd0cf11e0) {
    throw new FileError("This is an old Excel file (.xls) or has a password. In Excel use File → Save As → Excel Workbook (.xlsx), without a password.");
  }
  if (buf.length > 4 && buf.readUInt32LE(0) === 0x04034b50) {
    try {
      return readXlsx(buf);
    } catch (err) {
      if (err instanceof FileError) throw err;
      throw new FileError("This Excel file could not be read. Open it in Excel, save it again as .xlsx and try once more.");
    }
  }
  if (buf.includes(0)) throw new FileError("Please choose an Excel (.xlsx) or CSV file.");
  return readCsv(buf.toString("utf8"));
}

/* ── Who is in it ────────────────────────────────────────────────────────── */

const PHONE_HEAD = /whats\s*app|phone|mobile|\bmob\b|number|contact|cell|\bph\b|\bno\b/i;
export const tidyName = (v) => String(v || "").replace(/[\p{Cc}\p{Cf}]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60).trim();

/**
 * Finds the name and number columns and returns who can be messaged:
 *   { contacts: [{ row, name, phone }], problems: [{ row, name, value, reason }], repeated, columns }
 * The number column is the one holding the most valid mobile numbers, so the
 * headings can be worded any way, or be missing.
 */
export function contactsFromRows(allRows) {
  const rows = allRows.filter((r) => r.cells.some((c) => c));
  const width = rows.reduce((n, r) => Math.max(n, r.cells.length), 0);
  const firstValid = rows.findIndex((r) => r.cells.some((c) => cleanNumber(c)));
  if (firstValid < 0) throw new FileError("No valid mobile numbers were found. Put names in one column and 10-digit WhatsApp numbers in another.");

  // The heading: the nearest row above the first number that has words in it
  // and looks like one ("Name", "Phone number").
  const headAt = rows.slice(0, firstValid).findLastIndex((r) => r.cells.some((c) => /name/i.test(c) || PHONE_HEAD.test(c)));
  const head = headAt >= 0 ? rows[headAt].cells : [];
  const data = rows.slice(headAt + 1);
  if (data.length > MAX_ROWS) throw new FileError(`This file has more than ${MAX_ROWS} rows. Split it into smaller files.`);

  const cols = Array.from({ length: width }, (_, i) => i);
  const score = (i) => data.filter((r) => cleanNumber(r.cells[i])).length;
  const best = Math.max(...cols.map(score));
  // A phone and a WhatsApp column side by side: the WhatsApp one, if it is filled in
  const phoneCol = cols.find((i) => /whats\s*app/i.test(head[i] || "") && score(i) >= best / 2) ?? cols.find((i) => score(i) === best);

  const letters = (i) => data.filter((r) => /\p{L}{2}/u.test(r.cells[i] || "")).length;
  const others = cols.filter((i) => i !== phoneCol);
  const named = others.filter((i) => /name/i.test(head[i] || ""));
  const mostWords = Math.max(0, ...others.map(letters));
  const nameCol = named.find((i) => data.some((r) => r.cells[i])) ?? (mostWords ? others.find((i) => letters(i) === mostWords) : undefined);

  const contacts = [], problems = [], seen = new Set();
  let repeated = 0;
  for (const r of data) {
    const name = nameCol === undefined ? "" : tidyName(r.cells[nameCol]);
    const value = r.cells[phoneCol] || "";
    const phone = cleanNumber(value);
    if (!phone) {
      if (value || name) problems.push({ row: r.row, name, value: value.slice(0, 40), reason: value ? "Not a valid 10-digit mobile number" : "No number" });
    } else if (seen.has(phone)) repeated += 1;
    else { seen.add(phone); contacts.push({ row: r.row, name, phone }); }
  }
  return { contacts, problems, repeated, columns: { name: nameCol === undefined ? "" : head[nameCol] || `Column ${nameCol + 1}`, phone: head[phoneCol] || `Column ${phoneCol + 1}` } };
}

export const contactsFromFile = (buf) => contactsFromRows(readRows(buf));
