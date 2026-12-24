import { AlertCircle } from "lucide-react";

/** The list of what is missing or wrong, shown just above a form's Next / Submit button. */
export default function FormErrors({ messages = [], title }) {
  const list = [...new Set(messages.filter(Boolean))];
  if (!list.length) return null;
  return (
    <div
      role="alert"
      className="mt-8 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700 dark:border-red-800/50 dark:bg-red-950/40 dark:text-red-300"
    >
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="min-w-0">
        <p className="font-black">{title || (list.length === 1 ? "Please fix this to continue:" : `Please fix these ${list.length} things to continue:`)}</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-5 font-semibold">
          {list.map((message) => <li key={message}>{message}</li>)}
        </ul>
      </div>
    </div>
  );
}

/** Brings the first field marked with data-field-error into view (`wait`: ms until it is on the page). */
export function showFirstError(wait = 60) {
  setTimeout(() => {
    document.querySelector("[data-field-error]")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, wait);
}

/** What to tell the person when sending failed. `status`: the server's answer, when there was one. */
export function sendErrorText({ status, message } = {}) {
  if (!status) return "We could not reach our server. Please check your internet connection and try again.";
  return message || "Something went wrong on our side. Please try again in a minute.";
}
