// Takes the class, board and plan picked on the home page to the parent enquiry form, which
// reads these once and clears them. A board the form doesn't offer for that class is left out.
const FORM_BOARD = {
  school: { CBSE: "CBSE", ICSE: "ICSE", IGCSE: "IGCSE", IB: "IB", NIOS: "NIOS" },
  senior: { CBSE: "CBSE", ICSE: "ISC", IGCSE: "IGCSE", IB: "IB", StateBoard: "State Board" },
};

// want.picked: the visitor has chosen something. Until then nothing is filled in for them.
export function carryToForm(want, plan) {
  if (!want.picked && !plan) return;
  const board = { 11: FORM_BOARD.senior, 12: FORM_BOARD.senior }[want.klass] || (Number(want.klass) <= 10 ? FORM_BOARD.school : {});
  const keep = { prefilledClass: want.klass, prefilledBoard: want.boardPicked || plan ? board[want.board] : "", prefilledPlan: plan };
  try {
    Object.entries(keep).forEach(([name, value]) => (value ? localStorage.setItem(name, value) : localStorage.removeItem(name)));
  } catch { /* private window: the form simply opens empty */ }
}
