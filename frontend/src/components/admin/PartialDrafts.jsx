import { useState } from "react";
import { MapPin, Phone, RefreshCw, Search, Trash2, UserPlus } from "lucide-react";

const BATCH = 10;

const when = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : "";

function Empty({ icon: Icon, title, children, spin = false }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 p-16 text-center">
      <Icon className={`mx-auto mb-4 h-12 w-12 text-slate-300 dark:text-slate-600 ${spin ? "animate-spin" : ""}`} />
      <p className="text-base font-bold text-slate-500 dark:text-slate-400">{title}</p>
      {children && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{children}</p>}
    </div>
  );
}

/** Every word must be somewhere in the row; digits alone are part of a phone number. */
function matches(record, search) {
  const query = search.trim().toLowerCase();
  if (!query) return true;
  const digits = /[a-z]/.test(query) ? "" : query.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  if (digits.length >= 3 && record.whatsapp.includes(digits)) return true;
  const text = [record.name, record.tutorCode, record.stoppedAt, ...record.fields.map((f) => f.value)].join(" ").toLowerCase();
  return query.split(/\s+/).every((word) => text.includes(word));
}

function DraftCard({ record, onDelete }) {
  const { name, whatsapp, location, fields, completed, total, stoppedAt, alreadyTutor, tutorCode, startedAt, updatedAt } = record;
  const callable = /^\d{10}$/.test(whatsapp);
  const mapsUrl =
    location?.latitude != null && location?.longitude != null
      ? `https://www.google.com/maps?q=${location.latitude},${location.longitude}`
      : "";
  return (
    <article className="glass-card rounded-2xl p-5">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
          {completed} of {total} filled
        </span>
        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
          {stoppedAt.startsWith("Filled in") ? stoppedAt : `Stopped at: ${stoppedAt}`}
        </span>
        {alreadyTutor && (
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
            Already a tutor{tutorCode && `: ${tutorCode}`}
          </span>
        )}
        <span className="ml-auto text-xs font-medium text-slate-500 dark:text-slate-400">Last change {when(updatedAt)}</span>
      </div>

      <h3 className="break-words text-base font-bold text-slate-900 dark:text-slate-100">
        {name || <span className="font-semibold italic text-slate-500 dark:text-slate-400">Name not filled in</span>}
      </h3>

      <dl className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map((field) => (
          <div
            key={field.key}
            className={`rounded-xl border p-3 ${
              field.value
                ? "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
                : "border-dashed border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900/40"
            }`}
          >
            <dt className="text-xs font-semibold text-slate-500 dark:text-slate-400">{field.label}</dt>
            <dd className={`mt-0.5 break-words text-sm ${field.value ? "font-semibold text-slate-800 dark:text-slate-100" : "text-slate-500 dark:text-slate-400"}`}>
              {field.value || (field.key === "consent" ? "Not ticked" : "Not filled in")}
              {field.note && <span className="mt-0.5 block text-xs font-medium text-amber-700 dark:text-amber-300">{field.note}</span>}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
        {callable ? (
          <>
            <a
              href={`tel:+91${whatsapp}`}
              className="flex items-center gap-1 rounded-xl bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-100 dark:bg-sky-900/20 dark:text-sky-300 dark:hover:bg-sky-900/40"
            >
              <Phone className="h-3.5 w-3.5" /> Call
            </a>
            <a
              href={`https://wa.me/91${whatsapp}`}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-300 dark:hover:bg-emerald-900/40"
            >
              WhatsApp
            </a>
          </>
        ) : (
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">No full number, so they can't be contacted</span>
        )}
        {mapsUrl && (
          <a
            href={mapsUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-900/20 dark:text-indigo-300 dark:hover:bg-indigo-900/40"
          >
            <MapPin className="h-3.5 w-3.5" /> Open on map
          </a>
        )}
        <span className="text-xs text-slate-500 dark:text-slate-400">Started {when(startedAt)}</span>
        <button
          type="button"
          onClick={() => onDelete(record._id)}
          className="ml-auto flex cursor-pointer items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
        >
          <Trash2 className="h-3.5 w-3.5" /> Delete
        </button>
      </div>
    </article>
  );
}

/** Partial tutor forms that were started but not submitted: who, what they filled in, and where they stopped. */
export default function PartialDrafts({ records, search, loading, onDelete }) {
  const [visible, setVisible] = useState(BATCH);
  const found = records.filter((record) => matches(record, search));

  if (loading && records.length === 0) return <Empty icon={RefreshCw} spin title="Loading unfinished forms…" />;
  if (records.length === 0) {
    return (
      <Empty icon={UserPlus} title="No unfinished forms">
        A tutor who leaves the Partial Verification page before pressing Submit appears here.
      </Empty>
    );
  }
  if (found.length === 0) return <Empty icon={Search} title={`No unfinished form matches "${search.trim()}"`} />;

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600 dark:text-slate-300">
        These tutors left before pressing Submit. An entry goes away when they submit, or after 30 days without a change.
      </p>
      {found.slice(0, visible).map((record) => (
        <DraftCard key={record._id} record={record} onDelete={onDelete} />
      ))}
      {found.length > visible && (
        <button
          type="button"
          onClick={() => setVisible((count) => count + BATCH)}
          className="w-full cursor-pointer rounded-2xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Show 10 more ({found.length - visible} remaining)
        </button>
      )}
    </div>
  );
}
