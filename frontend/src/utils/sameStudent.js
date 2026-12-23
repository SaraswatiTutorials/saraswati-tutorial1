// Finds parent enquiries that name the same student. A family sometimes sends more than one
// request for one child (another class, plan or phone number) to compare the fees they are
// quoted, so these are shown side by side in the admin panel ("Same Student").
// Nothing is changed or hidden here; this only reads the list.

// "Rahul  Sharma", "sharma rahul" and "Rahul Sharma." give the same key
export function studentNameKey(name) {
  return String(name || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .sort()
    .join(" ");
}

function lastTenDigits(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : "";
}

const plain = (value) => String(value || "").trim().toLowerCase().replace(/\s+/g, " ");

export const monthlyFeeOf = (lead) => {
  const fee = Number(lead?.monthlyFees ?? lead?.finalPrice);
  return Number.isFinite(fee) && fee > 0 ? fee : null;
};

// How sure we are that the requests are for one child
export const MATCH_LEVELS = {
  phone: { rank: 0, label: "Same phone number", hint: "Same student name and the same phone or WhatsApp number." },
  details: { rank: 1, label: "Same area, school or class", hint: "Same student name, and the area, school or class also match." },
  name: { rank: 2, label: "Name match only", hint: "Only the student name is the same. It may be a different child." },
};

function sharesValue(rows, pick) {
  const seen = new Map();
  for (const { lead, ward } of rows) {
    const values = new Set(pick(lead, ward).filter(Boolean));
    for (const value of values) {
      const owner = seen.get(value);
      if (owner !== undefined && owner !== lead._id) return true;
      seen.set(value, lead._id);
    }
  }
  return false;
}

// One group for each student name that appears in two or more enquiries.
// Each group: { key, studentName, rows: [{ lead, ward }] oldest first, id, level,
// sharedPhone, fees: { low, high, gap }, latestAt }
export function findSameStudentGroups(leads) {
  const byName = new Map();
  for (const lead of leads || []) {
    if (!lead?._id) continue;
    for (const ward of lead.wards || []) {
      const key = studentNameKey(ward?.studentName);
      if (!key) continue;
      if (!byName.has(key)) byName.set(key, new Map());
      const rows = byName.get(key);
      if (!rows.has(lead._id)) rows.set(lead._id, { lead, ward });
    }
  }

  const groups = [];
  for (const [key, rowMap] of byName) {
    if (rowMap.size < 2) continue;
    const rows = [...rowMap.values()].sort(
      (a, b) => new Date(a.lead.createdAt || 0) - new Date(b.lead.createdAt || 0)
    );

    const sharedPhone = sharesValue(rows, (lead) => [lastTenDigits(lead.phone), lastTenDigits(lead.whatsapp)]);
    const sharedDetails =
      sharesValue(rows, (lead) => [plain(lead.area)]) ||
      sharesValue(rows, (_, ward) => [plain(ward.schoolName)]) ||
      sharesValue(rows, (_, ward) => [plain(ward.classGrade)]);
    const level = sharedPhone ? "phone" : sharedDetails ? "details" : "name";

    const fees = rows.map(({ lead }) => monthlyFeeOf(lead)).filter((fee) => fee !== null);
    const low = fees.length ? Math.min(...fees) : null;
    const high = fees.length ? Math.max(...fees) : null;

    const newest = rows[rows.length - 1].lead;
    // The spelling used most often; the newest one when there is a tie
    const spellings = new Map();
    for (const { ward } of rows) {
      const name = String(ward.studentName || "").trim().replace(/\s+/g, " ");
      spellings.set(name, (spellings.get(name) || 0) + 1);
    }
    const studentName = [...spellings].reduce((best, entry) => (entry[1] >= best[1] ? entry : best))[0];
    groups.push({
      key,
      studentName,
      rows,
      // Changes when another request joins the group, so a checked group shows again
      id: `${key}#${rows.map(({ lead }) => lead._id).sort().join(",")}`,
      level,
      sharedPhone,
      fees: { low, high, gap: low !== null && high !== null ? high - low : 0 },
      latestAt: new Date(newest.createdAt || 0).getTime(),
    });
  }

  return groups.sort(
    (a, b) => MATCH_LEVELS[a.level].rank - MATCH_LEVELS[b.level].rank || b.latestAt - a.latestAt
  );
}

// leadId -> group, for the "Same student" tag on each lead row
export function groupsByLeadId(groups) {
  const map = new Map();
  for (const group of groups) {
    for (const { lead } of group.rows) {
      const current = map.get(lead._id);
      if (!current || MATCH_LEVELS[group.level].rank < MATCH_LEVELS[current.level].rank) map.set(lead._id, group);
    }
  }
  return map;
}
