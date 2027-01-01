/**
 * Long lists, as plain data.
 *
 * Mongoose turns every record it reads into a full document (change tracking,
 * casting, a class per sub-record), which a list that is only sent to a page has
 * no use for. Building a few hundred of them kept the server busy for over a
 * second, and every other request waited meanwhile. `.lean()` skips that, but also
 * skips the schema's defaults that pages rely on for older records (an empty list
 * where the field is missing). `plainDocs` puts those back:
 *
 *   plainDocs(Tutor, await Tutor.find().lean(), { without: ["phone"], also: ["organization"] })
 *
 * without  fields the query left out, so that they are not filled in
 * also     fields hidden by the schema (select: false) that the query asked for
 *
 * The result goes out as the same JSON as the full documents would
 * (tests/plainDocs.test.js), except that empty objects are not dropped.
 */
const compiled = new WeakMap(); // schema → its fields

const right = {
  String: (v) => typeof v === "string",
  Number: (v) => typeof v === "number",
  Boolean: (v) => typeof v === "boolean",
  Date: (v) => v instanceof Date,
};

function fieldsOf(schema) {
  if (!compiled.has(schema)) {
    compiled.set(schema, Object.entries(schema.paths)
      .filter(([path]) => path !== "_id" && !path.includes("$*"))
      .map(([path, type]) => {
        const element = type.caster && !type.schema ? type.caster : null;
        return {
          path, parts: path.split("."), type, hidden: type.options.select === false,
          list: Array.isArray(type.options.type) || type.instance === "Array" || type.instance === "DocumentArray",
          sub: type.schema || null,
          isRight: right[type.instance] || null,
          element, elementRight: element ? right[element.instance] || null : null,
          hasDefault: type.defaultValue !== undefined || type.instance === "Array" || type.instance === "DocumentArray",
        };
      }));
  }
  return compiled.get(schema);
}

// An old record can hold a number as text and so on: read the way the schema would
const cast = (type, value) => {
  try { return type.cast(value); } catch { return undefined; }
};

function fill(doc, schema, skip, also) {
  for (const f of fieldsOf(schema)) {
    if (skip?.has(f.parts[0]) || (f.hidden && !also?.has(f.path))) continue;
    const key = f.parts[f.parts.length - 1];
    let at = doc;
    for (let i = 0; i < f.parts.length - 1 && at; i++) {
      const part = f.parts[i];
      if (at[part] === undefined) {
        if (!f.hasDefault) { at = null; break; }
        at[part] = {};
      }
      at = at[part] && typeof at[part] === "object" ? at[part] : null;
    }
    if (!at) continue;

    const value = at[key];
    if (value === undefined) {
      if (!f.hasDefault) continue;
      const d = f.list && typeof f.type.defaultValue !== "function" ? [] : f.type.getDefault(null, false);
      if (d !== undefined) at[key] = d;
    } else if (value === null) {
      continue;
    } else if (f.list) {
      if (!Array.isArray(value)) at[key] = [value];
      if (f.sub) for (const item of at[key]) { if (item && typeof item === "object") fill(item, f.sub); }
      else if (f.elementRight && !at[key].every((v) => v == null || f.elementRight(v))) at[key] = at[key].map((v) => (v == null ? v : cast(f.element, v)));
    } else if (f.sub) {
      if (typeof value === "object") fill(value, f.sub);
    } else if (f.isRight && !f.isRight(value)) {
      at[key] = cast(f.type, value);
    }
  }
  return doc;
}

export function plainDocs(Model, rows, { without = [], also = [] } = {}) {
  const skip = new Set(without), extra = new Set(also);
  for (const row of rows) fill(row, Model.schema, skip, extra);
  return rows;
}
