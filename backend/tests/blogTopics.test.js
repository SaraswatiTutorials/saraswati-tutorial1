// Topics, excerpts and cover sizes on the Educational Blogs pages.
import { test } from "node:test";
import assert from "node:assert/strict";
import { coverUrl, getExcerpt, readMinutes, topicOf } from "../../frontend/src/utils/blog.js";

test("a post's topic is read from its title", () => {
  assert.equal(topicOf({ title: "How to Choose the Best Home Tutor for CBSE" }).id, "tutors");
  assert.equal(topicOf({ title: "Class 10 Board Exam Preparation" }).id, "exams");
  assert.equal(topicOf({ title: "Building Better Study Habits" }).id, "habits");
  assert.equal(topicOf({ title: "Is online tuition right for your child?" }).id, "parents");
  assert.equal(topicOf({}).id, "parents");
  assert.equal(topicOf(null).id, "parents");
});

test("excerpts are plain text cut at a word", () => {
  assert.equal(getExcerpt("<p>Maths &amp; Science&nbsp;tips</p>", 50), "Maths & Science tips");
  assert.equal(getExcerpt("<p>one two three</p>", 9), "one two...");
  assert.equal(readMinutes(""), 1);
  assert.equal(readMinutes("word ".repeat(401)), 3);
});

test("only Cloudinary covers are resized", () => {
  assert.equal(coverUrl("https://res.cloudinary.com/x/image/upload/v1/a.jpg", 800), "https://res.cloudinary.com/x/image/upload/f_auto,q_auto,c_limit,w_800/v1/a.jpg");
  assert.equal(coverUrl("https://example.com/a.jpg", 800), "https://example.com/a.jpg");
  assert.equal(coverUrl(undefined, 800), undefined);
});
