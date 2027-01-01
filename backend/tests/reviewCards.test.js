import test from "node:test";
import assert from "node:assert/strict";
import { SAID, reviewCards } from "../utils/reviewCards.js";
import { IMPROVE_OPTIONS, LIKED_OPTIONS } from "../utils/tutorFeedback.js";

const happy = {
  demoHappened: "yes", overall: 5, decision: "continue", ratings: { teaching: 5, punctuality: 4 },
  liked: ["Came on time", "Explains concepts clearly"], improve: ["Nothing, all good"], comment: "Sir explained fractions very patiently.",
};
const about = { subjects: "Maths, Science", grade: "8" };
const textOf = (cards, key) => cards.find((c) => c.key === key)?.text;

test("a happy parent gets several cards, all from their own answers", () => {
  const cards = reviewCards(happy, about);
  assert.deepEqual(cards.map((c) => c.key), ["comment", "liked", "ratings", "short"]);
  assert.equal(textOf(cards, "comment"), happy.comment);
  assert.equal(textOf(cards, "liked"), "We had a Class 8 Maths and Science demo class through Saraswati Tutorials. The tutor came on time and explains concepts clearly.");
  assert.equal(textOf(cards, "ratings"), "Our Class 8 Maths and Science demo class through Saraswati Tutorials. Teaching and explanation: excellent. Punctuality: very good.");
  assert.equal(textOf(cards, "short"), "Our Class 8 Maths and Science demo class through Saraswati Tutorials was excellent. We would like to continue with this tutor.");
});

test("an unhappy parent gets cards too, and the complaint is in them", () => {
  const cards = reviewCards({ demoHappened: "yes", overall: 2, decision: "another", liked: ["Came on time"], improve: ["Explained too fast"] }, {});
  assert.match(textOf(cards, "liked"), /came on time\. What could be better: the tutor explained too fast\.$/);
  assert.equal(textOf(cards, "short"), "Our demo class through Saraswati Tutorials was fair. We have asked for a different tutor.");
  assert.match(textOf(reviewCards({ demoHappened: "yes", overall: 1, improve: ["Came late"] }), "short"), /was poor\. What could be better: the tutor came late\./);
});

test("no cards without the parent's own answers", () => {
  assert.deepEqual(reviewCards({ ...happy, enteredBy: "admin" }, about), []);
  assert.deepEqual(reviewCards({ demoHappened: "not_yet" }, about), []);
  assert.deepEqual(reviewCards(null), []);
});

test("every choice on the form has its words", () => {
  for (const choice of [...LIKED_OPTIONS, ...IMPROVE_OPTIONS]) if (choice !== "Nothing, all good") assert.ok(SAID[choice], choice);
});
