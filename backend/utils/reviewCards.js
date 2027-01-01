// Google review cards made from a parent's own feedback (the demo feedback form). Each card is
// one way to say what that parent told us; they copy one and post it themselves.
//
// Keep it within Google's review rules: only what this parent answered, the complaints as well
// as the praise, for every parent whatever they rated. Never a name of the child or the tutor.
import { RATING_ASPECTS } from "./tutorFeedback.js";

const WORDS = ["", "poor", "fair", "good", "very good", "excellent"];
// The form's choices, as the end of "The tutor ..." (tests check that none is missing)
export const SAID = {
  "Explains concepts clearly": "explains concepts clearly", "Patient with my child": "was patient with my child",
  "Came on time": "came on time", "Friendly and polite": "was friendly and polite",
  "Engaging and interactive": "kept the class engaging and interactive", "Well prepared": "was well prepared",
  "Strong in the subject": "is strong in the subject", "Gave practice work": "gave practice work",
  "Explained too fast": "explained too fast", "Came late": "came late", "Not well prepared": "was not well prepared",
  "Hard to understand": "was hard to understand", "Child was not comfortable": "did not make my child comfortable",
  "Too strict": "was too strict", "Not engaging": "was not engaging",
};
const DECIDED = { continue: "We would like to continue with this tutor.", another: "We have asked for a different tutor." };

const list = (items) => (items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : items[0] || "");
const gradeName = (grade) => { const g = String(grade || "").trim(); return /^\d+$/.test(g) ? `Class ${g}` : g; };

/** feedback: a saved TutorFeedback or the checked answers. Returns [{ key, title, text }]. */
export function reviewCards(feedback, { subjects = "", grade = "" } = {}) {
  if (!feedback || feedback.enteredBy || feedback.demoHappened !== "yes" || !feedback.overall) return [];
  const subject = list(String(subjects).split(",").map((s) => s.trim()).filter(Boolean));
  const demo = [gradeName(grade), subject, "demo class"].filter(Boolean).join(" ");
  const said = (choices) => list((choices || []).map((c) => SAID[c]).filter(Boolean));
  const liked = said(feedback.liked);
  const improve = said(feedback.improve);
  const but = improve ? ` What could be better: the tutor ${improve}.` : "";
  const decided = DECIDED[feedback.decision] ? ` ${DECIDED[feedback.decision]}` : "";
  const rated = RATING_ASPECTS.filter((a) => feedback.ratings?.[a.key])
    .map((a) => `${a.label.replace("How comfortable your child felt", "How comfortable my child felt").replace("&", "and")}: ${WORDS[feedback.ratings[a.key]]}.`);
  const comment = String(feedback.comment || "").trim();

  return [
    comment.length >= 10 && { key: "comment", title: "Your comment", text: comment },
    liked && { key: "liked", title: "What you liked", text: `We had a ${demo} through Saraswati Tutorials. The tutor ${liked}.${but}` },
    rated.length > 1 && { key: "ratings", title: "Your ratings", text: `Our ${demo} through Saraswati Tutorials. ${rated.join(" ")}${but}` },
    { key: "short", title: "Short", text: `Our ${demo} through Saraswati Tutorials was ${WORDS[feedback.overall]}.${liked ? "" : but}${decided}` },
  ].filter(Boolean);
}
