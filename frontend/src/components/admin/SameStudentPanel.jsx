import React, { useMemo, useState } from "react";
import { AlertTriangle, Check, Edit, Eye, EyeOff, IndianRupee, PhoneCall, RotateCcw, UsersRound } from "lucide-react";
import { MATCH_LEVELS, monthlyFeeOf } from "../../utils/sameStudent";

// "Same Student" in Parent Leads: every student name that appears in more than one
// enquiry, with the requests side by side so a team member can see what changed
// (class, plan, fee, phone) before agreeing a fee with the family.

const PLAN_NAMES = { elite: "Elite", advance: "Advance", foundation: "Foundation" };

const LEVEL_TONES = {
  phone: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30",
  details: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30",
  name: "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
};

const LEVEL_EDGES = { phone: "before:bg-rose-500", details: "before:bg-amber-400", name: "before:bg-slate-300 dark:before:bg-slate-600" };

const rupees = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

function shortDate(value) {
  const date = new Date(value || 0);
  if (Number.isNaN(date.getTime()) || !value) return "—";
  return date.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}

function subjectsOf(ward) {
  const list = Array.isArray(ward?.subjectsNeeded) ? ward.subjectsNeeded : String(ward?.subjectsNeeded || "").split(",");
  return list.map((s) => String(s).trim()).filter(Boolean).join(", ");
}

function modeOf(lead) {
  const mode = String(lead.preferredMode || "").toLowerCase();
  if (mode.includes("online")) return "Online";
  if (mode.includes("home") || mode.includes("person")) return `Home${lead.area ? ` · ${lead.area}` : ""}`;
  return lead.area || "";
}

// Rows of the comparison table: label + value for one request
const FIELDS = [
  { label: "Parent", get: ({ lead }) => lead.parentName || "" },
  { label: "Phone", get: ({ lead }) => lead.phone || "", key: (v) => String(v).replace(/\D/g, "").slice(-10) },
  { label: "Class", get: ({ ward }) => (ward.classGrade ? `Class ${String(ward.classGrade).replace(/^class\s*/i, "")}` : "") },
  { label: "Board", get: ({ ward }) => ward.curriculum || "" },
  { label: "School", get: ({ ward }) => ward.schoolName || "" },
  { label: "Subjects", get: ({ ward }) => subjectsOf(ward) },
  { label: "Mode / area", get: ({ lead }) => modeOf(lead) },
  { label: "Plan", get: ({ lead }) => (lead.planType ? PLAN_NAMES[lead.planType] || lead.planType : "") },
  { label: "Days × hours", get: ({ lead }) => (lead.daysPerWeek ? `${lead.daysPerWeek} days × ${lead.hoursPerDay || "?"} h` : "") },
  { label: "Monthly fee", get: ({ lead }) => (monthlyFeeOf(lead) ? rupees(monthlyFeeOf(lead)) : ""), fee: true },
  { label: "Status", get: ({ lead }) => lead.status || "New Lead" },
];

const same = (v) => String(v).trim().toLowerCase().replace(/\s+/g, " ");

function GroupCard({ group, checked, visibleIds, onOpenLead, onEditLead, onToggleChecked }) {
  const level = MATCH_LEVELS[group.level];
  const { low, high, gap } = group.fees;
  const table = FIELDS.map((field) => {
    const values = group.rows.map((row) => field.get(row));
    const filled = values.filter(Boolean).map(field.key || same);
    return { ...field, values, differs: new Set(filled).size > 1 };
  });
  const changed = table.filter((row) => row.differs && row.label !== "Status").map((row) => row.label.toLowerCase());

  return (
    <article
      id={`same-${group.key.replace(/\s+/g, "-")}`}
      className={`relative scroll-mt-24 overflow-hidden rounded-2xl bg-white dark:bg-slate-900 shadow-[0_1px_3px_rgba(15,23,42,0.06)] ring-1 ring-slate-200/70 dark:ring-slate-800 before:absolute before:inset-y-0 before:left-0 before:w-1 ${LEVEL_EDGES[group.level]} ${checked ? "opacity-75" : ""}`}
    >
      <header className="flex flex-col gap-3 border-b border-slate-100 dark:border-slate-800 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-base font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300" aria-hidden="true">
            {(group.studentName || "?").trim().charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h3 className="break-words text-base font-semibold text-slate-900 dark:text-white">
              {group.studentName || "Unnamed student"}
              <span className="ml-2 text-sm font-medium text-slate-500 dark:text-slate-400">{group.rows.length} requests</span>
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span title={level.hint} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${LEVEL_TONES[group.level]}`}>
                {group.level === "phone" ? <PhoneCall className="h-3 w-3" /> : <UsersRound className="h-3 w-3" />}
                {level.label}
              </span>
              {gap > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30">
                  <IndianRupee className="h-3 w-3" />
                  Fees quoted {rupees(low)} – {rupees(high)} · gap {rupees(gap)}
                </span>
              )}
              {checked && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <Check className="h-3 w-3" /> Checked
                </span>
              )}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onToggleChecked(group.id)}
          className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer ${
            checked
              ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              : "bg-slate-900 text-white hover:bg-black dark:bg-indigo-600 dark:hover:bg-indigo-500"
          }`}
        >
          {checked ? <><RotateCcw className="h-4 w-4" /> Move back to “To check”</> : <><Check className="h-4 w-4" /> Mark as checked</>}
        </button>
      </header>

      {changed.length > 0 && (
        <p className="flex items-start gap-2 bg-amber-50/70 px-5 py-2.5 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Different between the requests: <strong className="font-semibold">{changed.join(", ")}</strong>. These are marked in yellow below.</span>
        </p>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 text-left dark:bg-slate-800/60">
              <th scope="col" className="sticky left-0 z-10 w-24 bg-slate-50 px-4 py-3 text-xs dark:bg-slate-800 sm:w-32 sm:px-5 font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Request</th>
              {group.rows.map(({ lead }, i) => {
                const fee = monthlyFeeOf(lead);
                return (
                  <th key={lead._id} scope="col" className="min-w-[180px] px-4 py-3 align-top font-normal">
                    <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {i === 0 ? "First" : i === group.rows.length - 1 ? "Latest" : `No. ${i + 1}`}
                      {lead.requirementId ? ` · ${lead.requirementId}` : ""}
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{shortDate(lead.createdAt)}</span>
                    {gap > 0 && fee === low && (
                      <span className="mt-1 inline-block rounded-md bg-emerald-600 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">Lowest fee</span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {table.map((row) => (
              <tr key={row.label}>
                <th scope="row" className="sticky left-0 z-10 bg-white px-4 py-2.5 text-left text-xs font-semibold text-slate-500 dark:bg-slate-900 dark:text-slate-400 sm:px-5">{row.label}</th>
                {row.values.map((value, i) => (
                  <td
                    key={group.rows[i].lead._id}
                    className={`px-4 py-2.5 align-top break-words ${
                      row.differs && value ? "bg-amber-50 font-semibold text-amber-950 dark:bg-amber-500/10 dark:text-amber-100" : "text-slate-700 dark:text-slate-200"
                    } ${row.fee && value ? "tabular-nums" : ""}`}
                  >
                    {value || <span className="text-slate-400 dark:text-slate-500">—</span>}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row" className="sticky left-0 z-10 bg-white px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:bg-slate-900 dark:text-slate-400 sm:px-5">Open</th>
              {group.rows.map(({ lead }) => {
                const shown = visibleIds.has(lead._id);
                return (
                  <td key={lead._id} className="px-4 py-3 align-top">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenLead(lead, shown)}
                        title={shown ? "Show this lead in Active Leads" : "This copy is hidden in Active Leads as a duplicate. Opens the lead it is grouped with."}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25 cursor-pointer"
                      >
                        {shown ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                        {shown ? "Open lead" : "Hidden copy"}
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditLead(lead)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                      >
                        <Edit className="h-3.5 w-3.5" /> Edit
                      </button>
                    </div>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </article>
  );
}

export default function SameStudentPanel({ groups, checkedIds, visibleIds, onOpenLead, onEditLead, onToggleChecked, ready }) {
  const [view, setView] = useState("open");
  const [showNameOnly, setShowNameOnly] = useState(true);

  const toCheck = useMemo(() => groups.filter((g) => !checkedIds.has(g.id)), [groups, checkedIds]);
  const checked = useMemo(() => groups.filter((g) => checkedIds.has(g.id)), [groups, checkedIds]);
  const list = (view === "open" ? toCheck : checked).filter((g) => showNameOnly || g.level !== "name");
  const counts = {
    phone: toCheck.filter((g) => g.level === "phone").length,
    gap: toCheck.filter((g) => g.fees.gap > 0).length,
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] dark:bg-slate-900 dark:shadow-none">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">The same student in more than one request</h3>
            <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">
              Some families fill the form again with another class, plan or phone number to compare fees.
              Before you agree a fee, check here. Requests from the same phone number come first.
            </p>
          </div>
          <dl className="grid shrink-0 grid-cols-3 gap-2 text-center">
            {[
              { label: "To check", value: toCheck.length, tone: "text-slate-900 dark:text-white" },
              { label: "Same phone", value: counts.phone, tone: "text-rose-600 dark:text-rose-300" },
              { label: "Different fees", value: counts.gap, tone: "text-emerald-700 dark:text-emerald-300" },
            ].map((s) => (
              <div key={s.label} className="min-w-[92px] rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/60">
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{s.label}</dt>
                <dd className={`mt-0.5 text-xl font-bold tabular-nums ${s.tone}`}>{ready ? s.value : "…"}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
          {[
            { key: "open", label: `To check (${toCheck.length})` },
            { key: "checked", label: `Checked (${checked.length})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setView(tab.key)}
              aria-pressed={view === tab.key}
              className={`h-9 rounded-full px-4 text-sm font-semibold transition cursor-pointer ${
                view === tab.key
                  ? "bg-slate-900 text-white dark:bg-indigo-600"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
          <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={showNameOnly}
              onChange={(e) => setShowNameOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
            />
            Show “name match only”
          </label>
        </div>
      </div>

      {!ready ? (
        <p className="rounded-2xl bg-white px-6 py-10 text-center text-sm font-medium text-slate-500 dark:bg-slate-900 dark:text-slate-400">Loading all leads…</p>
      ) : list.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl bg-white px-6 py-12 text-center dark:bg-slate-900">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
            <Check className="h-7 w-7" aria-hidden="true" />
          </span>
          <p className="mt-4 text-sm font-medium text-slate-500 dark:text-slate-400">
            {view === "open" ? "Nothing to check. No student name appears in two requests." : "No checked groups yet."}
          </p>
        </div>
      ) : (
        list.map((group) => (
          <GroupCard
            key={group.id}
            group={group}
            checked={checkedIds.has(group.id)}
            visibleIds={visibleIds}
            onOpenLead={onOpenLead}
            onEditLead={onEditLead}
            onToggleChecked={onToggleChecked}
          />
        ))
      )}
    </div>
  );
}
