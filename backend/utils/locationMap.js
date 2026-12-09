/**
 * Panel 1's "Location map" (Insights): where parents and tutors are, and what
 * stage or status each is at. Only reads.
 *
 * Exact and approximate places are kept apart, because most records do not
 * have a pin of their own (9 Dec 2026: 83 of 421 parents):
 *   Parents  exact: the pin from the enquiry form.
 *            approximate: no pin, but a pincode where exact pins exist; placed
 *            at the middle of those pins (the "centre" of that pincode).
 *            The rest have no location and are only counted.
 *   Tutors   exact: picked on the map at registration, or found from their
 *            full home address. approximate: found from part of the address
 *            or the pincode, or the centre of an area they teach in.
 *   Partial tutors (short form): the pin they picked. Those who have since
 *            registered in full are left out, as their tutor record is shown.
 * Archived enquiries and demo/test records are left out.
 *
 * Coordinates are rounded to 3 decimals (about 100 m), enough for a city map
 * and not a doorstep. No names, phone numbers or addresses are sent: only the
 * requirement ID or tutor ID, the area name and the pincode.
 */

export const COORD_DECIMALS = 3;

// Old lead statuses, as the admin dashboard reads them (normalizeLeadStatus)
const STAGE_ALIASES = {
  New: "New Lead", Contacted: "Fees Finalized", Assigned: "Demo Scheduled",
  Closed: "Enrolled", Won: "Enrolled", Lost: "Rejected",
};
export const normalizeStage = (status) => (!status ? "New Lead" : STAGE_ALIASES[status] || status);

const TUTOR_KINDS = new Set(["approved", "pending", "rejected"]);

const round = (v) => Number(Number(v).toFixed(COORD_DECIMALS));

export function hasPin(lat, lng) {
  if (lat === null || lat === undefined || lat === "" || lng === null || lng === undefined || lng === "") return false;
  const a = Number(lat);
  const b = Number(lng);
  return Number.isFinite(a) && Number.isFinite(b) && !(a === 0 && b === 0) && Math.abs(a) <= 90 && Math.abs(b) <= 180;
}

/** The first Indian pincode (6 digits, not starting with 0) found in the values. */
export function pincodeOf(...values) {
  for (const v of values) {
    const m = String(v || "").match(/(?<!\d)[1-9]\d{5}(?!\d)/);
    if (m) return m[0];
  }
  return "";
}

/** How a registered tutor's pin was found, and whether it is only approximate. */
export function tutorPlacement(t) {
  if (t.geoSource === "backfill") return { approx: true, how: "Centre of an area they teach in" };
  if (t.geoSource === "home-address") {
    if (t.geoPrecision === "full address") return { approx: false, how: "From their full address" };
    if (t.geoPrecision === "pincode") return { approx: true, how: "From their pincode" };
    return { approx: true, how: "From the area in their address" };
  }
  return { approx: false, how: "Picked on the map" };
}

/**
 * @param {{ leads: object[], tutors: object[], partials: object[] }} records  raw MongoDB documents
 */
export function buildLocationMap({ leads = [], tutors = [], partials = [] } = {}) {
  // The middle of the exact pins in each pincode, from everyone with one
  const sums = new Map();
  const addToPincode = (code, lat, lng) => {
    if (!code) return;
    const s = sums.get(code) || { lat: 0, lng: 0, n: 0 };
    s.lat += Number(lat); s.lng += Number(lng); s.n += 1;
    sums.set(code, s);
  };
  for (const l of leads) {
    if (hasPin(l.latitude, l.longitude)) addToPincode(pincodeOf(l.pincode, l.address), l.latitude, l.longitude);
  }
  for (const t of tutors) {
    if (hasPin(t.latitude, t.longitude) && t.geoSource !== "backfill") {
      addToPincode(pincodeOf(t.pincode, t.fullAddress), t.latitude, t.longitude);
    }
  }
  for (const p of partials) {
    const loc = p.location || {};
    if (!p.isDemo && hasPin(loc.latitude, loc.longitude)) addToPincode(pincodeOf(loc.pincode, loc.fullAddress), loc.latitude, loc.longitude);
  }
  const centreOf = (code) => {
    const s = code && sums.get(code);
    return s ? { lat: s.lat / s.n, lng: s.lng / s.n } : null;
  };

  const parents = [];
  let parentsNoLocation = 0;
  for (const l of leads) {
    if (l.archived === true || l.isDemoRecord === true) continue;
    const code = pincodeOf(l.pincode, l.address);
    const base = { ref: l.requirementId || "", stage: normalizeStage(l.status), area: String(l.area || "").trim(), pincode: code };
    if (hasPin(l.latitude, l.longitude)) {
      parents.push({ ...base, lat: round(l.latitude), lng: round(l.longitude), approx: false, how: "Pin from the enquiry form" });
      continue;
    }
    const centre = centreOf(code);
    if (centre) {
      parents.push({ ...base, lat: round(centre.lat), lng: round(centre.lng), approx: true, how: `Centre of pincode ${code}` });
    } else {
      parentsNoLocation += 1;
    }
  }

  const tutorRows = [];
  let tutorsNoLocation = 0;
  for (const t of tutors) {
    if (t.isDemo === true) continue;
    if (!hasPin(t.latitude, t.longitude)) { tutorsNoLocation += 1; continue; }
    tutorRows.push({
      ref: t.tutorCode || "",
      kind: TUTOR_KINDS.has(t.status) ? t.status : "pending",
      area: String(t.area || "").trim(),
      pincode: pincodeOf(t.pincode, t.fullAddress),
      lat: round(t.latitude), lng: round(t.longitude),
      ...tutorPlacement(t),
    });
  }
  let partialsNoLocation = 0;
  for (const p of partials) {
    if (p.isDemo === true || p.registeredTutorId) continue;
    const loc = p.location || {};
    if (!hasPin(loc.latitude, loc.longitude)) { partialsNoLocation += 1; continue; }
    tutorRows.push({
      ref: p.tutorCode || "",
      kind: "partial",
      area: String(loc.area || "").trim(),
      pincode: pincodeOf(loc.pincode, loc.fullAddress),
      lat: round(loc.latitude), lng: round(loc.longitude),
      approx: false, how: "Picked on the map (short form)",
    });
  }

  return {
    parents,
    tutors: tutorRows,
    totals: {
      parents: parents.length + parentsNoLocation,
      parentsExact: parents.filter((p) => !p.approx).length,
      parentsApprox: parents.filter((p) => p.approx).length,
      parentsNoLocation,
      tutors: tutorRows.filter((t) => t.kind !== "partial").length + tutorsNoLocation,
      tutorsExact: tutorRows.filter((t) => t.kind !== "partial" && !t.approx).length,
      tutorsApprox: tutorRows.filter((t) => t.kind !== "partial" && t.approx).length,
      tutorsNoLocation,
      partials: tutorRows.filter((t) => t.kind === "partial").length + partialsNoLocation,
      partialsNoLocation,
    },
  };
}

/** Reads the three collections (fields the map needs only) and builds the map data. */
export async function locationMapData(db) {
  const [leads, tutors, partials] = await Promise.all([
    db.collection("parentenquiries").find(
      { archived: { $ne: true }, isDemoRecord: { $ne: true } },
      { projection: { requirementId: 1, status: 1, latitude: 1, longitude: 1, area: 1, pincode: 1, address: 1 } },
    ).toArray(),
    // geoSource / geoPrecision are written by scripts/repinTutorsFromAddress.js and
    // the backfill, outside the Mongoose schema, so the collection is read directly
    db.collection("tutors").find({}, {
      projection: { tutorCode: 1, status: 1, latitude: 1, longitude: 1, geoSource: 1, geoPrecision: 1, area: 1, pincode: 1, fullAddress: 1, isDemo: 1 },
    }).toArray(),
    db.collection("partialtutors").find({}, {
      projection: { tutorCode: 1, location: 1, registeredTutorId: 1, isDemo: 1 },
    }).toArray(),
  ]);
  return { generatedAt: new Date().toISOString(), ...buildLocationMap({ leads, tutors, partials }) };
}
