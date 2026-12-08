import assert from "node:assert/strict";
import test from "node:test";
const base = process.env.TEST_URL || "http://localhost:3000";
async function workspace() {
  let cookie = "";
  async function call(path: string, body?: any, method?: string) {
    const r = await fetch(base + "/api/" + path, {
      method: method || (body ? "POST" : "GET"),
      headers: {
        ...(cookie ? { Cookie: cookie } : {}),
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const c = r.headers.get("set-cookie");
    if (c) cookie = c.split(";")[0];
    return { status: r.status, data: await r.json() };
  }
  await call("state");
  return call;
}
test("API: CRUD survives separate requests, stays isolated, and deletion persists", async () => {
  const a = await workspace(),
    b = await workspace();
  const made = await a("resources", {
    kind: "notes",
    title: "Persistence test",
    data: { content: "Saved on server", tags: "test" },
  });
  assert.equal(made.status, 201);
  const id = made.data.id;
  assert.equal(
    (await a("resources/" + id)).data.data.content,
    "Saved on server",
  );
  assert.equal((await b("resources/" + id)).status, 404);
  assert.equal(
    (await b("resources/" + id, { title: "Hijack" }, "PATCH")).status,
    404,
  );
  await a("resources/" + id, { title: "Updated note" }, "PATCH");
  assert.equal(
    (await a("state")).data.items.find((x: any) => x.id === id).title,
    "Updated note",
  );
  assert.equal((await a("resources/" + id, undefined, "DELETE")).status, 200);
  assert.equal((await a("resources/" + id)).status, 404);
});
test("API: assessments, evidence protection and review scheduling", async () => {
  const a = await workspace();
  assert.equal(
    (
      await a("resources", {
        kind: "assessment_attempts",
        title: "Forged",
        data: { score: 100 },
      })
    ).status,
    400,
  );
  const result = await a("assessment", { id: "algebra", answers: [1, 1, 2] });
  assert.equal(result.data.data.score, 100);
  assert.equal(
    (await a("resources/" + result.data.id, { data: { score: 0 } }, "PATCH"))
      .status,
    403,
  );
  const state = await a("state"),
    card = state.data.items.find((x: any) => x.kind === "flashcards");
  const reviewed = await a("review", { id: card.id, rating: "good" });
  assert.equal(reviewed.data.data.reviews, 1);
  assert.equal(reviewed.data.data.interval, 1);
  assert.equal(
    (await a("assessment", { id: "algebra", answers: [] })).status,
    400,
  );
});
test("API: focus state persists, pauses, resumes and uses server timing", async () => {
  const a = await workspace();
  const started = await a("focus", {
    action: "start",
    minutes: 1,
    title: "Test focus",
  });
  assert.equal(started.status, 200);
  const id = started.data.id;
  assert.equal((await a("focus", { action: "start", minutes: 1 })).status, 409);
  const paused = await a("focus", { action: "pause", id });
  assert.equal(paused.data.data.status, "paused");
  assert.ok(paused.data.data.remaining <= 60);
  assert.equal(
    (await a("state")).data.items.find((x: any) => x.id === id).data.status,
    "paused",
  );
  assert.equal(
    (await a("focus", { action: "resume", id })).data.data.status,
    "running",
  );
  const finished = await a("focus", { action: "finish", id });
  assert.equal(finished.data.data.status, "completed");
  assert.ok(finished.data.data.elapsed <= 60);
});
test("API: document upload validation, search content and ownership", async () => {
  const session = await fetch(base + "/api/state"),
    cookie = session.headers.get("set-cookie")!.split(";")[0],
    form = new FormData();
  form.append(
    "file",
    new File(["A useful fact about energy."], "energy.txt", {
      type: "text/plain",
    }),
  );
  const r = await fetch(base + "/api/upload", {
    method: "POST",
    headers: { Cookie: cookie },
    body: form,
  });
  assert.equal(r.status, 201);
  const doc = await r.json();
  assert.equal(doc.data.content, "A useful fact about energy.");
  assert.equal(doc.data.authorized, false);
  const bad = new FormData();
  bad.append("file", new File(["bad"], "payload.html", { type: "text/html" }));
  assert.equal(
    (
      await fetch(base + "/api/upload", {
        method: "POST",
        headers: { Cookie: cookie },
        body: bad,
      })
    ).status,
    415,
  );
});
test("API: source/CSRF protection and explicit unavailable AI", async () => {
  const a = await workspace();
  const config = await a("config");
  if (!config.data.ai) {
    const state = await a("state"),
      convo = state.data.items.find((x: any) => x.kind === "conversations");
    const result = await a("chat", {
      conversationId: convo.id,
      text: "Help me",
      mode: "Guided learning",
      subject: "Math",
      useKnowledge: false,
    });
    assert.equal(result.status, 503);
    assert.match(result.data.error, /OPENAI_API_KEY/);
  }
  const r = await fetch(base + "/api/resources", {
    method: "POST",
    headers: {
      Origin: "https://malicious.invalid",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ kind: "notes", title: "CSRF" }),
  });
  assert.equal(r.status, 401);
  assert.equal(
    (await a("resources", { kind: "notes", title: "" })).status,
    400,
  );
});
test("API: lessons are idempotent and cannot be marked for other users", async () => {
  const a = await workspace(),
    b = await workspace(),
    state = await a("state"),
    course = state.data.items.find((x: any) => x.kind === "courses");
  const input = { courseId: course.id, lessonId: course.data.lessons[0].id };
  const p = await a("lesson", input),
    again = await a("lesson", input);
  assert.equal(p.data.id, again.data.id);
  assert.equal((await b("lesson", input)).status, 404);
});
test("API: habit check-in toggles once per day", async () => {
  const a = await workspace(),
    s = await a("state"),
    habit = s.data.items.find((x: any) => x.kind === "habits");
  await a("habit", { id: habit.id });
  assert.equal(
    (await a("state")).data.items.filter((x: any) => x.kind === "habit_entries")
      .length,
    1,
  );
  await a("habit", { id: habit.id });
  assert.equal(
    (await a("state")).data.items.filter((x: any) => x.kind === "habit_entries")
      .length,
    0,
  );
});

test("API: practical starter, authoritative checkpoint, persistence and course import", async () => {
  const a = await workspace(),
    b = await workspace();
  const course = (await a("courses/starter", {})).data;
  assert.equal(course.data.lessons.length, 4);
  assert.equal((await a("courses/starter", {})).data.id, course.id);
  const input = { courseId: course.id, lessonId: course.data.lessons[0].id };
  assert.equal((await a("lesson", input)).status, 409);
  const wrong = await a("lesson/check", { ...input, answer: 1 });
  assert.equal(wrong.data.data.check.correct, false);
  assert.equal(wrong.data.data.completed, false);
  assert.equal((await a("lesson", input)).status, 409);
  assert.equal((await b("lesson/check", { ...input, answer: 0 })).status, 404);
  const right = await a("lesson/check", { ...input, answer: 0 });
  assert.equal(right.data.data.check.correct, true);
  const done = await a("lesson", input);
  assert.equal(done.data.data.completed, true);
  const lessons = course.data.lessons.map((l: any, i: number) =>
    i === 0 ? { ...l, check: { ...l.check, answer: 1 } } : l,
  );
  await a("resources/" + course.id, { data: { lessons } }, "PATCH");
  assert.equal(
    (await a("lesson", input)).status,
    409,
    "editing a checkpoint invalidates stale correctness evidence",
  );
  const imported = await a("courses/import", {
    text: JSON.stringify({
      title: "Pasted course",
      lessons: [
        {
          id: "step",
          title: "Do the thing",
          content: "1. Set up. 2. Try it.",
          practice: "Do it yourself.",
          videoUrl: "https://youtu.be/dQw4w9WgXcQ",
          transcript: "Pasted transcript",
        },
      ],
    }),
  });
  assert.equal(imported.status, 201);
  assert.equal(
    (await a("resources/" + imported.data.id)).data.data.lessons[0].transcript,
    "Pasted transcript",
  );
  assert.equal(
    (await a("courses/import", { text: "this is not JSON" })).status,
    400,
  );
});
test("API: focus configuration, objective ownership, early transitions and concurrent protection", async () => {
  const a = await workspace(),
    b = await workspace(),
    state = await a("state"),
    task = state.data.items.find((x: any) => x.kind === "tasks");
  assert.equal(
    (await b("focus", { action: "start", minutes: 1, taskId: task.id })).status,
    404,
  );
  const session = (
    await a("focus", {
      action: "start",
      minutes: 1,
      breakMinutes: 2,
      autoBreak: true,
      taskId: task.id,
    })
  ).data;
  assert.equal(session.data.taskId, task.id);
  assert.equal(session.title, task.title);
  assert.equal(session.data.breakDuration, 120);
  assert.equal(
    (await a("focus", { action: "next", id: session.id })).status,
    409,
  );
  const pauses = await Promise.all([
    a("focus", { action: "pause", id: session.id }),
    a("focus", { action: "pause", id: session.id }),
  ]);
  assert.deepEqual(pauses.map((x) => x.status).sort(), [200, 409]);
  assert.equal(
    (await a("focus", { action: "resume", id: session.id })).status,
    200,
  );
  assert.equal(
    (await a("focus", { action: "finish", id: session.id })).data.data.status,
    "completed",
  );
});
