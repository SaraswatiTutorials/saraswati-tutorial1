import React, { useState } from "react";
import { Check, ChevronDown, History, Pencil, Phone, User } from "lucide-react";
import {
  FEEDBACK_CATEGORY_LABELS,
  FEEDBACK_SOURCE_LABELS,
  FEEDBACK_STATUSES,
  feedbackStatus,
} from "../../data/feedbackConfig";

const fmt = (d) => {
  if (!d) return "";
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit",
  });
};

/**
 * One feedback issue, with its stage (New / In progress / Resolved / Won't fix)
 * and the admin's note. onUpdate(record, { status?, note? }) saves the change
 * and resolves to true when it was saved.
 */
export default function FeedbackCard({ fb, onUpdate, saving }) {
  const current = feedbackStatus(fb.status);
  const [editingNote, setEditingNote] = useState(false);
  const [note, setNote] = useState(fb.adminNote || "");
  const [showHistory, setShowHistory] = useState(false);
  const history = fb.statusHistory || [];

  const setStatus = (status) => {
    if (status === fb.status || saving) return;
    onUpdate(fb, { status });
  };

  const saveNote = async () => {
    if (await onUpdate(fb, { note })) setEditingNote(false);
  };

  return (
    <div className={`glass-card rounded-2xl border-l-4 p-5 ${current.edge}`}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${current.badge}`}>{current.label}</span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
            fb.source === "tutor-registration"
              ? "bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300"
              : "bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
          }`}
        >
          {FEEDBACK_SOURCE_LABELS[fb.source] || fb.source}
        </span>
        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
          {FEEDBACK_CATEGORY_LABELS[fb.category] || "Other"}
        </span>
        {fb.step > 0 && <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">On step {fb.step}</span>}
        <span className="ml-auto text-xs font-medium text-slate-400 dark:text-slate-500">{fmt(fb.createdAt)}</span>
      </div>

      <p className="whitespace-pre-wrap break-words text-sm text-slate-800 dark:text-slate-200">{fb.message}</p>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1">
          <User className="h-3.5 w-3.5" />
          {fb.name || <span className="font-normal italic">No name</span>}
        </span>
        {fb.phone ? (
          <a href={`tel:${fb.phone}`} className="flex items-center gap-1 text-indigo-600 hover:underline dark:text-indigo-300">
            <Phone className="h-3.5 w-3.5" />
            {fb.phone}
          </a>
        ) : (
          <span className="flex items-center gap-1 font-normal italic">
            <Phone className="h-3.5 w-3.5" />
            No phone
          </span>
        )}
      </div>

      {/* Admin: stage and note */}
      <div className="mt-4 border-t border-slate-200/70 pt-4 dark:border-slate-700/60">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Stage</span>
          <div className="inline-flex flex-wrap gap-1.5" role="radiogroup" aria-label="Feedback stage">
            {FEEDBACK_STATUSES.map((s) => {
              const on = s.key === fb.status;
              return (
                <button
                  key={s.key}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  title={s.hint}
                  disabled={saving}
                  onClick={() => setStatus(s.key)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition disabled:opacity-60 ${
                    on
                      ? s.active
                      : "cursor-pointer border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  }`}
                >
                  {on && <Check className="h-3.5 w-3.5" />}
                  {s.label}
                </button>
              );
            })}
          </div>
          {saving && <span className="text-xs text-slate-400">Saving…</span>}
          {!editingNote && (
            <button
              type="button"
              onClick={() => { setNote(fb.adminNote || ""); setEditingNote(true); }}
              className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-950/40 cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
              {fb.adminNote ? "Edit note" : "Add note"}
            </button>
          )}
        </div>

        {editingNote ? (
          <div className="mt-3">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={1000}
              rows={2}
              autoFocus
              placeholder="What was done, or what is next (only admins see this)"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-indigo-900/40"
            />
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={saveNote}
                disabled={saving}
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
              >
                Save note
              </button>
              <button
                type="button"
                onClick={() => setEditingNote(false)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : fb.adminNote ? (
          <p className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
            <span className="mr-1 font-semibold text-slate-500 dark:text-slate-400">Note:</span>
            {fb.adminNote}
          </p>
        ) : null}

        {fb.statusUpdatedAt && (
          <div className="mt-2 flex flex-wrap items-center gap-x-3 text-xs text-slate-400 dark:text-slate-500">
            <span>Last changed {fmt(fb.statusUpdatedAt)}{fb.statusUpdatedBy ? ` by ${fb.statusUpdatedBy}` : ""}</span>
            {history.length > 1 && (
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                aria-expanded={showHistory}
                className="inline-flex items-center gap-1 font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
              >
                <History className="h-3.5 w-3.5" />
                History ({history.length})
                <ChevronDown className={`h-3.5 w-3.5 transition ${showHistory ? "rotate-180" : ""}`} />
              </button>
            )}
          </div>
        )}
        {showHistory && (
          <ol className="mt-2 space-y-1 border-l-2 border-slate-200 pl-3 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
            {[...history].reverse().map((h, i) => (
              <li key={i}>
                <span className="font-semibold text-slate-700 dark:text-slate-200">{feedbackStatus(h.status).label}</span>
                {" · "}{fmt(h.at)}{h.by ? ` · ${h.by}` : ""}
                {h.note ? <span className="block text-slate-500 dark:text-slate-400">“{h.note}”</span> : null}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
