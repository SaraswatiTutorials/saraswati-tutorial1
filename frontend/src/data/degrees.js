// Degrees a tutor can pick in the Qualification box: [what is filled in, the full name].
// They can still type anything that is not here.
const DEGREES = [
  ["10th Pass", "Class 10, SSLC"], ["12th Pass", "Class 12, PUC"],
  ["12th Pass (Science)", "Class 12, PUC"], ["12th Pass (Commerce)", "Class 12, PUC"], ["12th Pass (Arts)", "Class 12, PUC"],
  ["HSC (12th Pass)", "Higher Secondary"], ["Intermediate (12th Pass)", "Class 12"], ["PUC (12th Pass)", "Pre-University Course"],
  ["ACCA", "Chartered Certified Accountant"],
  ["B.A", "Bachelor of Arts"], ["B.A in Economics", "Bachelor of Arts"], ["B.A in English", "Bachelor of Arts"],
  ["B.A in Hindi", "Bachelor of Arts"], ["B.A in History", "Bachelor of Arts"], ["B.A in Psychology", "Bachelor of Arts"],
  ["B.A LLB", "Arts and Law"], ["B.A B.Ed", "Arts and Education"], ["B.Arch", "Bachelor of Architecture"],
  ["BAMS", "Ayurvedic Medicine and Surgery"], ["BBA", "Bachelor of Business Administration"], ["BBM", "Bachelor of Business Management"],
  ["BCA", "Bachelor of Computer Applications"], ["B.Com", "Bachelor of Commerce"], ["B.Com (Hons)", "Bachelor of Commerce, Honours"],
  ["B.Des", "Bachelor of Design"], ["BDS", "Bachelor of Dental Surgery"], ["B.E", "Bachelor of Engineering"],
  ["B.Ed", "Bachelor of Education"], ["B.El.Ed", "Bachelor of Elementary Education"], ["BFA", "Bachelor of Fine Arts"],
  ["BHM", "Bachelor of Hotel Management"], ["BHMS", "Homeopathic Medicine and Surgery"], ["B.Lib", "Bachelor of Library Science"],
  ["B.Music", "Bachelor of Music"], ["B.P.Ed", "Bachelor of Physical Education"], ["B.Pharm", "Bachelor of Pharmacy"],
  ["BPT", "Bachelor of Physiotherapy"], ["BS", "Bachelor of Science"], ["B.Sc", "Bachelor of Science"],
  ["B.Sc B.Ed", "Science and Education"], ["B.Sc in Biology", "Bachelor of Science"], ["B.Sc in Biotechnology", "Bachelor of Science"],
  ["B.Sc in Chemistry", "Bachelor of Science"], ["B.Sc in Computer Science", "Bachelor of Science"], ["B.Sc in Mathematics", "Bachelor of Science"],
  ["B.Sc in Physics", "Bachelor of Science"], ["B.Sc Nursing", "Bachelor of Science"], ["B.Stat", "Bachelor of Statistics"],
  ["BSW", "Bachelor of Social Work"], ["B.Tech", "Bachelor of Technology"], ["B.Tech in Computer Science", "Bachelor of Technology"],
  ["B.Tech in Electronics", "Bachelor of Technology"], ["B.Tech in Mechanical", "Bachelor of Technology"], ["B.V.Sc", "Bachelor of Veterinary Science"],
  ["CA", "Chartered Accountant"], ["CFA", "Chartered Financial Analyst"], ["CMA", "Cost and Management Accountant"], ["CS", "Company Secretary"],
  ["CTET Qualified", "Central Teacher Eligibility Test"],
  ["D.El.Ed", "Diploma in Elementary Education"], ["D.Ed", "Diploma in Education"], ["D.Pharm", "Diploma in Pharmacy"],
  ["Diploma", "Any subject"], ["Diploma in Computer Applications", "DCA"], ["Diploma in Engineering", "Polytechnic"],
  ["ECCE", "Early Childhood Care and Education"], ["GNM", "General Nursing and Midwifery"], ["ITI", "Industrial Training Institute"],
  ["Integrated M.Sc", "Five-year Science"], ["LLB", "Bachelor of Laws"], ["LLM", "Master of Laws"],
  ["M.A", "Master of Arts"], ["M.A in Economics", "Master of Arts"], ["M.A in English", "Master of Arts"], ["M.A in Hindi", "Master of Arts"],
  ["M.A in History", "Master of Arts"], ["M.A in Psychology", "Master of Arts"], ["M.Arch", "Master of Architecture"],
  ["MBA", "Master of Business Administration"], ["MBBS", "Medicine and Surgery"], ["MCA", "Master of Computer Applications"],
  ["M.Com", "Master of Commerce"], ["MD", "Doctor of Medicine"], ["M.Des", "Master of Design"], ["M.E", "Master of Engineering"],
  ["M.Ed", "Master of Education"], ["MFA", "Master of Fine Arts"], ["M.Lib", "Master of Library Science"], ["Montessori Training", "Teacher training"],
  ["M.P.Ed", "Master of Physical Education"], ["M.Pharm", "Master of Pharmacy"], ["M.Phil", "Master of Philosophy"], ["MS", "Master of Science"],
  ["M.Sc", "Master of Science"], ["M.Sc in Biology", "Master of Science"], ["M.Sc in Biotechnology", "Master of Science"],
  ["M.Sc in Chemistry", "Master of Science"], ["M.Sc in Computer Science", "Master of Science"], ["M.Sc in Mathematics", "Master of Science"],
  ["M.Sc in Physics", "Master of Science"], ["M.Stat", "Master of Statistics"], ["MSW", "Master of Social Work"], ["M.Tech", "Master of Technology"],
  ["NET Qualified", "National Eligibility Test"], ["NTT", "Nursery Teacher Training"],
  ["PGDCA", "PG Diploma in Computer Applications"], ["PGDM", "PG Diploma in Management"], ["Ph.D", "Doctor of Philosophy"],
  ["Ph.D in Chemistry", "Doctor of Philosophy"], ["Ph.D in Mathematics", "Doctor of Philosophy"], ["Ph.D in Physics", "Doctor of Philosophy"],
  ["PTT", "Primary Teacher Training"], ["Pursuing B.Com", "Still studying"], ["Pursuing B.Sc", "Still studying"],
  ["Pursuing B.Tech", "Still studying"], ["Pursuing MBBS", "Still studying"], ["TET Qualified", "Teacher Eligibility Test"], ["TTC", "Teacher Training Course"],
].map(([value, name]) => ({ value, name }));

// Shown when the box is opened, before anything is typed
const COMMON = ["12th Pass", "B.Ed", "B.Sc", "B.A", "B.Com", "B.Tech", "B.E", "BCA", "M.Sc", "M.A", "M.Com", "M.Tech", "MBA", "Ph.D"]
  .map((v) => DEGREES.find((d) => d.value === v));

// "b.sc", "BSc" and "B Sc" are the same
const plain = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** The part being typed now: after the last comma, so "B.Ed, M" looks for M. */
const typing = (text) => text.slice(text.lastIndexOf(",") + 1);

/** The common ones when nothing is typed yet, else degrees that start with it; from 3 letters on also by full name or subject. */
export function findDegrees(text) {
  const q = plain(typing(text));
  if (!q) return typing(text).trim() ? [] : COMMON;
  const starts = DEGREES.filter((d) => plain(d.value).startsWith(q)).sort((a, b) => a.value.length - b.value.length || a.value.localeCompare(b.value));
  if (q.length < 3) return starts;
  return [...starts, ...DEGREES.filter((d) => !starts.includes(d)
    && (plain(d.name).startsWith(q) || `${d.value} ${d.name}`.split(/\s+/).some((w) => plain(w).startsWith(q))))];
}

/** The box after a degree is picked: only the part being typed is replaced. */
export function pickDegree(text, degree) {
  const before = text.slice(0, text.lastIndexOf(",") + 1);
  return before ? `${before} ${degree}` : degree;
}
