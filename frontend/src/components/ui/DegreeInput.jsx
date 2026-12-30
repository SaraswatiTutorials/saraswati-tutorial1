import { useEffect, useId, useRef, useState } from "react";
import { findDegrees, pickDegree } from "../../data/degrees";

/**
 * A text box that shows matching degrees while typing ("B" → B.A, B.E, B.Ed…).
 * Anything can still be typed. `onValue` gets the new text; other props go to the input.
 */
export default function DegreeInput({ value, onValue, onBlur, className, ...props }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const list = useRef(null);
  const id = useId();
  const found = open ? findDegrees(value) : [];
  const shown = found.length > 0;

  useEffect(() => {
    if (active >= 0) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const pick = (degree) => {
    onValue(pickDegree(value, degree));
    setOpen(false);
    setActive(-1);
  };

  const onKeyDown = (e) => {
    if (!shown) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (e.key === "ArrowDown" ? (i + 1) % found.length : (i <= 0 ? found.length : i) - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      pick(found[active].value);
    } else if (e.key === "Escape") setOpen(false);
  };

  return (
    <>
      <input
        {...props}
        type="text"
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={shown}
        aria-controls={id}
        aria-activedescendant={shown && active >= 0 ? `${id}-${active}` : undefined}
        value={value}
        className={className}
        onChange={(e) => { onValue(e.target.value); setOpen(true); setActive(-1); }}
        // An empty box shows the common degrees at once
        onFocus={() => { if (!value.trim()) setOpen(true); }}
        onKeyDown={onKeyDown}
        onBlur={(e) => { setOpen(false); onBlur?.(e); }}
      />
      {shown && (
        <ul
          ref={list}
          id={id}
          role="listbox"
          aria-label="Degrees"
          // Keeps the cursor in the box, so a tap on the list (or its scrollbar) does not close it
          onMouseDown={(e) => e.preventDefault()}
          className="absolute inset-x-0 top-full z-30 mt-2 max-h-64 overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-slate-900"
        >
          {found.map((d, i) => (
            <li
              key={d.value}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === active}
              onClick={() => pick(d.value)}
              className={`flex cursor-pointer items-baseline justify-between gap-3 rounded-xl px-3 py-2.5 text-sm ${i === active ? "bg-blue-50 dark:bg-blue-500/15" : "hover:bg-slate-50 dark:hover:bg-white/5"}`}
            >
              <span className="font-bold text-slate-900 dark:text-white">{d.value}</span>
              <span className="text-right text-xs text-slate-500 dark:text-slate-400">{d.name}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
