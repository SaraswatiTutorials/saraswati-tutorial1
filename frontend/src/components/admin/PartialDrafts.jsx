import { useState } from "react";
import { ChevronDown, ChevronUp, MapPin, Phone, RefreshCw, Search, Trash2, UserPlus } from "lucide-react";

const PAGE = 25;

// No year: an unfinished form is kept for 30 days at most
const when = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })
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

const isFullNumber = (whatsapp) => /^\d{10}$/.test(whatsapp);
const LINK = "flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition";
const ICON_BUTTON =
  "flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500";
// Same columns for the heading and every row
const GRID = "xl:grid-cols-[2rem_minmax(0,1.5fr)_minmax(0,1.2fr)_minmax(0,1.1fr)_minmax(0,1.3fr)_8rem_4.5rem]";

/** Every answer, what is missing, and how to reach them. Only shown for the row that is open. */
function Details({ record }) {
  const { whatsapp, location, fields, startedAt } = record;
  const filled = fields.filter((field) => field.value);
  const missing = fields.filter((field) => !field.value).map((field) => field.label);
  const mapsUrl =
    location?.latitude != null && location?.longitude != null
      ? `https://www.google.com/maps?q=${location.latitude},${location.longitude}`
      : "";
  return (
    <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-4 dark:border-slate-800 dark:bg-slate-800/25 sm:px-5 xl:pl-[4.75rem]">
      <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
        {filled.map((field) => (
          <div key={field.key} className="min-w-0">
            <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">{field.label}</dt>
            <dd className="mt-0.5 break-words text-sm font-semibold text-slate-800 dark:text-slate-100">
              {field.value}
              {field.note && <span className="block text-xs font-medium text-amber-700 dark:text-amber-300">{field.note}</span>}
            </dd>
          </div>
        ))}
      </dl>
      {missing.length > 0 && (
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
          <span className="font-semibold">Not filled in:</span> {missing.join(", ")}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {isFullNumber(whatsapp) && (
          <>
            <a
              href={`tel:+91${whatsapp}`}
              className={`${LINK} border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 dark:border-sky-900/60 dark:bg-sky-900/20 dark:text-sky-300 dark:hover:bg-sky-900/40`}
            >
              <Phone className="h-3.5 w-3.5" /> Call
            </a>
            <a
              href={`https://wa.me/91${whatsapp}`}
              target="_blank"
              rel="noreferrer"
              className={`${LINK} border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-900/20 dark:text-emerald-300 dark:hover:bg-emerald-900/40`}
            >
              WhatsApp
            </a>
          </>
        )}
        {mapsUrl && (
          <a
            href={mapsUrl}
            target="_blank"
            rel="noreferrer"
            className={`${LINK} border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-900/20 dark:text-indigo-300 dark:hover:bg-indigo-900/40`}
          >
            <MapPin className="h-3.5 w-3.5" /> Open on map
          </a>
        )}
        <span className="text-xs text-slate-500 dark:text-slate-400">Started {when(startedAt)}</span>
      </div>
    </div>
  );
}

/** One tutor, one line. Clicking it opens the details. */
function Row({ record, number, open, onToggle, onDelete }) {
  const { _id, name, whatsapp, location, fields, completed, total, stoppedAt, alreadyTutor, tutorCode, updatedAt } = record;
  const valueOf = (key) => fields.find((field) => field.key === key)?.value;
  const place = location?.area || location?.placeLabel || "";
  const dash = <span className="text-slate-400 dark:text-slate-500">–</span>;
  const stopped = stoppedAt.startsWith("Filled in") ? "Submit button" : stoppedAt;
  const occupation = valueOf("occupation");
  const experience = valueOf("experience");
  return (
    <li>
      <div
        onClick={onToggle}
        className={`grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-2.5 text-sm transition hover:bg-slate-50 dark:hover:bg-slate-800/40 sm:px-5 ${GRID} ${
          open ? "bg-slate-50/70 dark:bg-slate-800/25" : ""
        }`}
      >
        <span className="hidden text-xs font-medium tabular-nums text-slate-400 xl:block">{number}</span>

        <div className="min-w-0">
          <p className="flex min-w-0 items-center gap-2">
            <span className={`truncate ${name ? "font-semibold text-slate-900 dark:text-white" : "italic text-slate-500 dark:text-slate-400"}`}>
              {name || "No name"}
            </span>
            {alreadyTutor && (
              <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                {tutorCode || "Already a tutor"}
              </span>
            )}
          </p>
          <p className="truncate text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {whatsapp ? `${whatsapp}${isFullNumber(whatsapp) ? "" : " (incomplete)"}` : "No number"}
            <span className="xl:hidden"> · {when(updatedAt)}</span>
          </p>
        </div>

        <div className="hidden min-w-0 xl:block">
          <p className="truncate text-slate-700 dark:text-slate-200">{occupation || experience || dash}</p>
          {occupation && experience && <p className="truncate text-xs text-slate-500 dark:text-slate-400">{experience}</p>}
        </div>
        <p className="hidden min-w-0 truncate text-slate-700 dark:text-slate-200 xl:block" title={place}>{place || dash}</p>

        <div className="order-last col-span-2 flex min-w-0 flex-wrap gap-x-2 text-xs text-slate-500 dark:text-slate-400 xl:order-none xl:col-span-1 xl:block">
          <p className="truncate font-semibold text-slate-800 dark:text-slate-100 xl:text-sm">
            <span className="font-medium text-slate-500 dark:text-slate-400 xl:hidden">Stopped at </span>{stopped}
          </p>
          <p>{completed} of {total} filled</p>
        </div>
        <p className="hidden text-xs text-slate-600 dark:text-slate-300 xl:block">{when(updatedAt)}</p>

        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            aria-expanded={open}
            aria-label={`${open ? "Hide" : "Show"} details of ${name || whatsapp || "this form"}`}
            title={open ? "Hide details" : "Show details"}
            onClick={(event) => { event.stopPropagation(); onToggle(); }}
            className={`${ICON_BUTTON} bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-300 dark:hover:bg-indigo-900/50`}
          >
            {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          <button
            type="button"
            aria-label={`Delete the form of ${name || whatsapp || "this person"}`}
            title="Delete"
            onClick={(event) => { event.stopPropagation(); onDelete(_id); }}
            className={`${ICON_BUTTON} bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-900/20 dark:text-rose-400 dark:hover:bg-rose-900/40`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
      {open && <Details record={record} />}
    </li>
  );
}

const SHOW = [
  { key: "all", label: "Everyone", test: () => true },
  { key: "reachable", label: "Can be contacted", test: (record) => isFullNumber(record.whatsapp) },
  { key: "unreachable", label: "No full number", test: (record) => !isFullNumber(record.whatsapp) },
];

/**
 * Partial tutor forms that were started but not submitted: a table with one line
 * per tutor, newest first, 25 to a page. Made to stay readable with hundreds.
 */
export default function PartialDrafts({ records, search, loading, onDelete }) {
  const [show, setShow] = useState("all");
  const [wantedPage, setPage] = useState(0);
  const [openId, setOpenId] = useState(null);

  if (loading && records.length === 0) return <Empty icon={RefreshCw} spin title="Loading unfinished forms…" />;
  if (records.length === 0) {
    return (
      <Empty icon={UserPlus} title="No unfinished forms">
        A tutor who leaves the Partial Verification page before pressing Submit appears here.
      </Empty>
    );
  }

  const searched = records.filter((record) => matches(record, search));
  const found = searched.filter(SHOW.find((option) => option.key === show).test);
  const pages = Math.max(1, Math.ceil(found.length / PAGE));
  const page = Math.min(wantedPage, pages - 1); // a search or a delete can leave fewer pages
  const first = page * PAGE;
  const turn = (to) => { setPage(to); setOpenId(null); };
  const pageButton =
    "cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-default disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800";

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2">
        <div className="flex flex-wrap gap-x-4 gap-y-1" role="group" aria-label="Show">
          {SHOW.map((option) => (
            <button
              key={option.key}
              type="button"
              aria-pressed={show === option.key}
              onClick={() => { setShow(option.key); turn(0); }}
              className={`cursor-pointer border-b-2 py-1 text-sm font-semibold transition ${
                show === option.key
                  ? "border-indigo-600 text-indigo-700 dark:border-indigo-400 dark:text-indigo-300"
                  : "border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              }`}
            >
              {option.label} ({searched.filter(option.test).length})
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 sm:ml-auto">Removed when they submit, or after 30 days without a change</p>
      </div>

      {found.length === 0 ? (
        <Empty icon={Search} title={search.trim() ? `No unfinished form matches "${search.trim()}"` : "Nobody in this list"} />
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)] ring-1 ring-slate-200/70 dark:bg-slate-900 dark:shadow-none dark:ring-slate-800">
          <div
            aria-hidden="true"
            className={`hidden gap-4 border-b border-slate-100 bg-slate-50 px-5 py-2.5 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400 xl:grid ${GRID}`}
          >
            <span>#</span>
            <span>Tutor</span>
            <span>Occupation, experience</span>
            <span>Area</span>
            <span>Stopped at</span>
            <span>Last change</span>
            <span />
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {found.slice(first, first + PAGE).map((record, index) => (
              <Row
                key={record._id}
                record={record}
                number={first + index + 1}
                open={openId === record._id}
                onToggle={() => setOpenId(openId === record._id ? null : record._id)}
                onDelete={onDelete}
              />
            ))}
          </ul>
          {pages > 1 && (
            <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 dark:border-slate-800 sm:px-5">
              <button type="button" disabled={page === 0} onClick={() => turn(page - 1)} className={pageButton}>Previous</button>
              <span className="text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                {first + 1}–{Math.min(first + PAGE, found.length)} of {found.length}
              </span>
              <button type="button" disabled={page >= pages - 1} onClick={() => turn(page + 1)} className={pageButton}>Next</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
