// Dates behind the planner on the Study Tips and Exam Preparation pages.
import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, daysBetween, examPlan, formatDay, isDate, revisionDates } from "../../frontend/src/utils/studyPlan.js";

test("dates cross months and leap days correctly", () => {
  assert.equal(addDays("2027-02-27", 3), "2027-03-02");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(daysBetween("2026-12-15", "2027-02-17"), 64);
  assert.equal(formatDay("2027-02-17"), "Wed, 17 Feb");
  assert.equal(formatDay("2027-02-17", { weekday: false, year: true }), "17 Feb 2027");
  assert.equal(isDate("2027-02-30"), false);
  assert.equal(isDate(""), false);
  assert.equal(isDate("2027-02-17"), true);
});

test("a chapter is revised after 1, 3, 7 and 21 days", () => {
  assert.deepEqual(revisionDates("2026-12-15").map((item) => item.date), ["2026-12-16", "2026-12-18", "2026-12-22", "2027-01-05"]);
});

test("a plan covers every day up to the exam once", () => {
  const today = "2026-12-15";
  for (let days = 1; days <= 200; days += 1) {
    for (const chapters of [0, 1, 5, 14, 60]) {
      const exam = addDays(today, days);
      const { phases, daysLeft } = examPlan({ today, exam, chapters });
      assert.equal(daysLeft, days);
      assert.equal(phases[0].from, today);
      assert.equal(phases.at(-1).to, addDays(exam, -1));
      assert.equal(phases.reduce((sum, phase) => sum + phase.days, 0), days);
      phases.forEach((phase, index) => {
        assert.ok(phase.days > 0);
        assert.equal(daysBetween(phase.from, phase.to), phase.days - 1);
        if (index) assert.equal(phase.from, addDays(phases[index - 1].to, 1));
      });
    }
  }
});

test("past and same-day exams have no plan", () => {
  assert.equal(examPlan({ today: "2026-12-15", exam: "2026-12-14" }).status, "past");
  assert.equal(examPlan({ today: "2026-12-15", exam: "2026-12-15" }).status, "today");
});
