import { useId, useRef, useState } from "react";

// One choice out of a row of buttons, with its panel. Arrow keys move between the buttons.
// Every panel stays in the page, so search engines and AI tools can read them all.
// Used by the ICSE page, Why Choose Us and the map on About Saraswati Tutorials.
// pick(index) chooses from code, for example after "Find me" on the map.
export function usePicker(count, start = 0) {
  const [picked, setPicked] = useState(start);
  const buttons = useRef([]);
  const id = useId();
  const onKeyDown = (event) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    const next = event.key === "Home" ? 0 : event.key === "End" ? count - 1 : step ? (picked + step + count) % count : null;
    if (next === null) return;
    event.preventDefault();
    setPicked(next);
    buttons.current[next]?.focus();
  };
  return {
    picked,
    pick: setPicked,
    list: { role: "tablist", onKeyDown },
    tab: (index) => ({
      ref: (node) => { buttons.current[index] = node; },
      type: "button",
      role: "tab",
      id: `${id}-tab-${index}`,
      "aria-controls": `${id}-panel-${index}`,
      "aria-selected": index === picked,
      tabIndex: index === picked ? 0 : -1,
      onClick: () => setPicked(index),
    }),
    panel: (index) => ({ role: "tabpanel", id: `${id}-panel-${index}`, "aria-labelledby": `${id}-tab-${index}`, hidden: index !== picked }),
  };
}
