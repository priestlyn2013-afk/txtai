import assert from "node:assert/strict";
import test from "node:test";
import {
  gradeAssessment,
  itemSchema,
  mastery,
  relevantContext,
  scheduleReview,
  timerRemaining,
  validateData,
  type Item,
} from "../lib/domain";
const item = (
  kind: Item["kind"],
  data: any = {},
  title = "Sample",
  at = "2026-12-06T12:00:00Z",
): Item => ({
  id: crypto.randomUUID(),
  kind,
  title,
  data,
  created_at: at,
  updated_at: at,
});
test("assessment grading is calculated from authoritative answers", () => {
  assert.equal(gradeAssessment("algebra", [1, 1, 2]).score, 100);
  assert.equal(gradeAssessment("algebra", [0, 0, 0]).score, 0);
  assert.equal(gradeAssessment("algebra", [1, 0, 0]).score, 33);
  assert.throws(() => gradeAssessment("algebra", [1]));
  assert.throws(() => gradeAssessment("algebra", [1, 1, 99]));
  assert.throws(() => gradeAssessment("invalid", [1, 1, 1]));
});
test("review scheduler uses actual ratings and preserves history", () => {
  const now = new Date("2026-12-06T12:00:00Z");
  const again = scheduleReview({}, "again", now),
    good = scheduleReview({}, "good", now),
    easy = scheduleReview({}, "easy", now);
  assert.equal(new Date(again.due).getTime() - now.getTime(), 600000);
  assert.equal(good.interval, 1);
  assert.equal(easy.interval, 4);
  assert.equal(again.correct, 0);
  assert.equal(good.correct, 1);
  assert.equal(scheduleReview(good, "good", now).reviews, 2);
  assert.ok(scheduleReview(good, "good", now).interval > good.interval);
});
test("learning activity alone does not grant mastery", () => {
  assert.equal(
    mastery([item("lesson_progress", { subject: "Math" })], "Math").label,
    "Not assessed",
  );
  const a = item("assessment_attempts", {
    subject: "Math",
    correct: 3,
    total: 3,
    evidence: ["recall", "understanding", "independent_application"],
  });
  assert.notEqual(mastery([a], "Math").label, "Mastered");
  assert.notEqual(mastery([a, a, a], "Math").label, "Mastered");
  const distinct = [0, 1, 2].map((i) => ({
    ...a,
    created_at: `2026-12-0${i + 1}T00:00:00Z`,
  }));
  assert.equal(mastery(distinct, "Math").label, "Mastered");
});
test("timer is based on end timestamp, not background ticks", () => {
  const now = Date.now();
  assert.equal(
    timerRemaining({ endsAt: now + 65000, status: "running" }, now),
    65,
  );
  assert.equal(
    timerRemaining({ endsAt: now - 100, status: "running" }, now),
    0,
  );
  assert.equal(
    timerRemaining({ remaining: 123, status: "paused" }, now + 99999),
    123,
  );
  assert.equal(timerRemaining({ status: "completed" }, now), 0);
});
test("retrieval respects authorization, relevance and bounded context", () => {
  const source = item(
      "documents",
      { content: "algebra equations", authorized: true },
      "Algebra",
    ),
    privateDoc = item(
      "documents",
      { content: "algebra secrets", authorized: false },
      "Secret",
    ),
    irrelevant = item("notes", { content: "gardening" }, "Plants");
  assert.deepEqual(
    relevantContext([source, privateDoc, irrelevant], "algebra").map(
      (x) => x.title,
    ),
    ["Algebra"],
  );
  assert.equal(
    relevantContext([source, source, source], "algebra", 1).length,
    1,
  );
});
test("resource validation rejects empty titles and unknown kinds", () => {
  assert.equal(
    itemSchema.safeParse({ kind: "notes", title: "  " }).success,
    false,
  );
  assert.equal(
    itemSchema.safeParse({ kind: "admin", title: "test" }).success,
    false,
  );
  assert.equal(
    itemSchema.safeParse({
      kind: "notes",
      title: "test",
      data: { content: "hello" },
    }).success,
    true,
  );
});

test("domain payload validation rejects invalid goals, course lessons and durations", () => {
  assert.throws(() => validateData("tasks", { minutes: -3 }));
  assert.throws(() => validateData("goals", { target: 3, progress: 4 }));
  assert.throws(() =>
    validateData("courses", {
      lessons: [
        { id: "same", title: "One", content: "Content" },
        { id: "same", title: "Two", content: "Content" },
      ],
    }),
  );
  assert.throws(() => validateData("flashcards", { answer: "" }));
  assert.equal(
    validateData("notes", { content: "A useful thought", authorized: false })
      .authorized,
    false,
  );
});
test("multiple-choice application cannot establish independent mastery", () => {
  const result = gradeAssessment("algebra", [1, 1, 2]);
  assert.ok(result.evidence.includes("application_choice"));
  assert.ok(!result.evidence.includes("independent_application"));
  const attempts = [1, 2, 3].map((d) =>
    item("assessment_attempts", result, "Test", `2026-12-0${d}T00:00:00Z`),
  );
  assert.notEqual(mastery(attempts, "Mathematics").label, "Mastered");
});
