import assert from "node:assert/strict";
import test from "node:test";
import {
  courseImportSchema,
  gradeLessonCheck,
  parseCourseImport,
  videoResource,
} from "../lib/courses";
import { timerRemaining, validateData } from "../lib/domain";
import { startFocus, transitionFocus } from "../lib/focus";
import { practicalCubeCourse } from "../lib/practical-course";
test("work ends, break catches up to the original deadline, and break time never becomes work", () => {
  const work = startFocus(1, 1, true, 0),
    rest = transitionFocus(work, "next", 65000);
  assert.equal(rest.phase, "break");
  assert.equal(rest.endsAt, 120000);
  assert.equal(rest.workElapsed, 60);
  assert.equal(timerRemaining(rest, 65000), 55);
  assert.equal(transitionFocus(rest, "finish", 90000).elapsed, 60);
  const overdue = transitionFocus(work, "next", 500000);
  assert.equal(timerRemaining(overdue, 500000), 0);
  assert.equal(overdue.phase, "break");
  const next = transitionFocus(overdue, "next", 500000);
  assert.equal(next.phase, "work");
  assert.equal(next.endsAt, 560000);
  assert.equal(next.duration, 120);
  assert.equal(transitionFocus(next, "finish", 515000).elapsed, 75);
});
test("pausing work and breaks preserves remaining time without inflating focus duration", () => {
  let s: Record<string, any> = startFocus(1, 1, true, 0);
  s = transitionFocus(s, "pause", 20000);
  assert.equal(timerRemaining(s, 90000), 40);
  s = transitionFocus(s, "resume", 100000);
  assert.equal(s.endsAt, 140000);
  s = transitionFocus(s, "next", 140000);
  s = transitionFocus(s, "pause", 150000);
  assert.equal(s.remaining, 50);
  s = transitionFocus(s, "resume", 300000);
  assert.equal(s.endsAt, 350000);
  assert.equal(transitionFocus(s, "finish", 320000).elapsed, 60);
});
test("illegal focus transitions fail rather than silently changing timestamps", () => {
  const s = startFocus(1, 1, false, 0);
  assert.throws(() => transitionFocus(s, "next", 20000));
  assert.throws(() => transitionFocus(s, "resume", 20000));
  const p = transitionFocus(s, "pause", 20000);
  assert.throws(() => transitionFocus(p, "pause", 20001));
  assert.throws(() => transitionFocus(p, "next", 900000));
  const finished = transitionFocus(s, "finish", 30000);
  assert.equal(finished.elapsed, 30);
  assert.throws(() => transitionFocus(finished, "next", 60000));
  const legacy = { status: "running", duration: 60, endsAt: 60000 };
  assert.equal(transitionFocus(legacy, "next", 60000).phase, "break");
});
test("practical course imports preserve practice, checkpoint, media and transcript with validation", () => {
  const course = courseImportSchema.parse(practicalCubeCourse);
  assert.equal(course.lessons.length, 4);
  const imported = parseCourseImport(
    JSON.stringify({
      ...course,
      lessons: [
        {
          ...course.lessons[0],
          videoUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
          transcript: "Actual pasted source words",
        },
      ],
    }),
  );
  assert.match(imported.lessons[0].videoUrl!, /youtube/);
  assert.equal(imported.lessons[0].transcript, "Actual pasted source words");
  assert.throws(() => parseCourseImport("{not valid json}"));
  assert.throws(() =>
    courseImportSchema.parse({
      ...course,
      lessons: [{ ...course.lessons[0], videoUrl: "javascript:alert(1)" }],
    }),
  );
  assert.throws(() =>
    courseImportSchema.parse({
      ...course,
      lessons: [
        {
          ...course.lessons[0],
          check: { ...course.lessons[0].check, answer: 99 },
        },
      ],
    }),
  );
  assert.equal(
    validateData("courses", imported).lessons[0].transcript,
    "Actual pasted source words",
  );
});
test("lesson checkpoints grade against stored answers, not a supplied correctness flag", () => {
  const lesson = practicalCubeCourse.lessons[0];
  assert.equal(gradeLessonCheck(lesson, 0).correct, true);
  assert.equal(gradeLessonCheck(lesson, 1).correct, false);
  assert.throws(() => gradeLessonCheck(lesson, 99));
});
test("video resources accept a narrow safe set without fetching or arbitrary iframe hosts", () => {
  assert.equal(
    videoResource("https://youtu.be/dQw4w9WgXcQ")?.embed,
    "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
  );
  assert.equal(videoResource("https://vimeo.com/123456")?.type, "vimeo");
  assert.equal(videoResource("https://example.com/lesson.mp4")?.type, "video");
  for (const bad of [
    "javascript:alert(1)",
    "http://youtube.com/watch?v=dQw4w9WgXcQ",
    "https://evil.example/embed/123",
    "https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ",
    "https://user:password@youtube.com/watch?v=dQw4w9WgXcQ",
  ])
    assert.equal(videoResource(bad), null);
});
