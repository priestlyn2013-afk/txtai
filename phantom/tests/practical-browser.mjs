import assert from "node:assert/strict";
import { expect } from "@playwright/test";
import { launchBrowser, base } from "./browser-utils.mjs";
const browser = await launchBrowser(),
  ctx = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    permissions: ["clipboard-read", "clipboard-write"],
  }),
  page = await ctx.newPage(),
  errors = [];
page.on("pageerror", (e) => errors.push(e.message));
try {
  await page.goto(base);
  await page.getByRole("heading", { name: /Good.*Learner/ }).waitFor();
  await page
    .locator(".sidebar")
    .getByRole("button", { name: "Learning Academy", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Start cube course", exact: true })
    .click();
  await page
    .getByRole("heading", { name: "Set up your cube", exact: true })
    .waitFor();
  await expect(
    page.getByRole("button", { name: /I tried this step/ }),
  ).toBeDisabled();
  await page.getByLabel("Whichever color is most common on that face").check();
  await page
    .getByRole("button", { name: "Check my answer", exact: true })
    .click();
  await expect(page.locator(".lesson-check .error-banner")).toContainText(
    "Not quite",
  );
  await page
    .getByLabel("Its center sticker in your chosen orientation")
    .check();
  await page
    .getByRole("button", { name: "Check my answer", exact: true })
    .click();
  await expect(page.locator(".lesson-check .success-banner")).toContainText(
    "Correct",
  );
  await page.getByRole("button", { name: /I tried this step/ }).click();
  await page
    .getByRole("heading", {
      name: "Make your first controlled turn",
      exact: true,
    })
    .waitFor();
  await page.reload();
  await page
    .getByRole("heading", {
      name: "Make your first controlled turn",
      exact: true,
    })
    .waitFor();
  console.log(
    "PASS: practical course checkpoints, wrong/correct feedback, saved path and resume",
  );
  await page
    .getByRole("button", { name: "Video & transcript", exact: true })
    .click();
  await page
    .getByLabel("Video URL", { exact: true })
    .fill("https://youtu.be/dQw4w9WgXcQ");
  await page
    .getByLabel("Transcript or your own source notes")
    .fill("A real pasted transcript, not a claim to have watched a video.");
  await page
    .getByRole("button", { name: "Save resources", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.reload();
  await page
    .getByRole("button", { name: "Load video player", exact: true })
    .waitFor();
  assert.equal(
    await page.locator(".lesson-video iframe").count(),
    0,
    "video host is not contacted until opt-in",
  );
  await page.getByText("Source transcript / notes", { exact: true }).click();
  await expect(page.locator(".lesson-transcript")).toContainText(
    "A real pasted transcript",
  );
  await page.getByRole("button", { name: "Copy course", exact: true }).click();
  const copied = await page.evaluate(() => navigator.clipboard.readText()),
    course = JSON.parse(copied);
  assert.equal(course.lessons[1].videoUrl, "https://youtu.be/dQw4w9WgXcQ");
  await page
    .getByRole("button", { name: "Learning Academy", exact: true })
    .last()
    .click();
  await page
    .getByRole("button", { name: "Import course", exact: true })
    .click();
  await page
    .getByLabel("Paste course JSON")
    .fill(JSON.stringify({ ...course, title: "My copied cube course" }));
  await page
    .getByRole("button", { name: "Import & save course", exact: true })
    .click();
  await page
    .getByRole("heading", { name: "My copied cube course", exact: true })
    .waitFor();
  console.log(
    "PASS: video/transcript persistence, player consent, copied and imported complete course",
  );
  await page
    .getByRole("button", { name: "Load practice scramble", exact: true })
    .click();
  await page.getByText(/PRACTICE EXAMPLE —/).waitFor();
  await page
    .getByRole("button", { name: "Solve this cube", exact: true })
    .click();
  await page
    .getByText("SOLUTION VERIFIED BY SIMULATION", { exact: true })
    .waitFor({ timeout: 30000 });
  assert.ok((await page.locator(".algorithm span").count()) > 0);
  await page
    .getByRole("button", { name: "I made that move", exact: true })
    .click();
  await expect(page.locator(".cube-solution h3")).toContainText("Move 2");
  await page.evaluate(() => {
    window.__spoken = [];
    window.speechSynthesis.speak = (utterance) => {
      window.__spoken.push(utterance.text);
      utterance.dispatchEvent(new Event("end"));
    };
  });
  await page
    .getByRole("button", { name: "Listen to move", exact: true })
    .click();
  assert.match(
    (await page.evaluate(() => window.__spoken))[0],
    /Turn only the .* face/,
  );
  const audio = await ctx.request.get(base + "/audio/koji-welcome.mp3");
  assert.equal(audio.status(), 200);
  assert.ok((await audio.body()).length > 1000);
  await page.reload();
  await page
    .getByRole("heading", { name: "My copied cube course", exact: true })
    .waitFor();
  await expect(page.locator(".cube-tool")).toContainText("PRACTICE EXAMPLE");
  console.log(
    "PASS: real browser-worker cube solution, move progression, preserved example labeling; speech wiring tested with a stub, recorded AI voice file available",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
  const overflow = await page.evaluate(() => ({
    width: innerWidth,
    scroll: document.documentElement.scrollWidth,
    elements: [...document.querySelectorAll("main *")]
      .filter((x) => x.getBoundingClientRect().right > innerWidth + 1)
      .map((x) => ({
        tag: x.tagName,
        cls: x.className,
        width: x.getBoundingClientRect().width,
        right: x.getBoundingClientRect().right,
      }))
      .slice(0, 15),
  }));
  if (overflow.scroll > overflow.width) {
    console.log(overflow);
    await page.screenshot({
      path: ".data/practical-overflow.png",
      fullPage: true,
    });
  }
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.screenshot({ path: ".data/practical-mobile.png", fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page
    .locator(".sidebar")
    .getByRole("button", { name: "KOJI AI Tutor", exact: false })
    .click();
  await page.getByLabel("Message KOJI").fill("Help me do this practical task.");
  let requests = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/chat")) requests++;
  });
  const chooser = page.waitForEvent("filechooser");
  await page
    .getByRole("button", { name: "Attach text or PDF", exact: true })
    .click();
  await (
    await chooser
  ).setFiles({
    name: "practical-source.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("User supplied practical reference material."),
  });
  await expect(page.locator(".chat-attachments")).toContainText(
    "practical-source.txt",
  );
  assert.equal(requests, 0, "attachment icon must not submit the chat form");
  assert.equal(
    await page.getByLabel("Message KOJI").inputValue(),
    "Help me do this practical task.",
  );
  await page.getByLabel("Teaching mode").selectOption("Practical how-to");
  const config = await (await ctx.request.get(base + "/api/config")).json();
  if (!config.ai) {
    await page
      .getByRole("button", { name: "Send message", exact: true })
      .click();
    await page
      .getByRole("alert")
      .filter({ hasText: "OPENAI_API_KEY" })
      .waitFor();
    await expect(page.locator(".chat-attachments")).toContainText(
      "practical-source.txt",
    );
    assert.equal(
      await page.getByLabel("Message KOJI").inputValue(),
      "Help me do this practical task.",
    );
  }
  console.log(
    "PASS: attachment button does not accidentally send; practical teaching mode; unavailable real AI preserves text and attachment",
  );
  await page
    .getByRole("button", { name: "Remove attachment practical-source.txt" })
    .click();
  await page.getByLabel("Message KOJI").fill("");
  await page.evaluate(() => {
    window.SpeechRecognition = class {
      start() {
        setTimeout(() => {
          this.onresult?.({
            results: [[{ transcript: "Help me with the next cube move" }]],
          });
          this.onend?.();
        }, 20);
      }
      stop() {
        this.onend?.();
      }
      abort() {
        this.onend?.();
      }
    };
  });
  const before = requests;
  await page
    .getByRole("button", { name: "Speak your message", exact: true })
    .click();
  await expect(page.getByLabel("Message KOJI")).toHaveValue(
    "Help me with the next cube move",
  );
  assert.equal(requests, before, "dictation stays editable until send");
  if (!config.ai) {
    await page.getByLabel("Send after speaking").check();
    await expect
      .poll(async () => {
        const s = await (await ctx.request.get(base + "/api/state")).json();
        return s.items.find((x) => x.kind === "preferences").data.voiceAutoSend;
      })
      .toBe(true);
    await page.getByLabel("Message KOJI").fill("");
    await page
      .getByRole("button", { name: "Speak your message", exact: true })
      .click();
    await expect.poll(() => requests).toBe(before + 1);
    await page
      .getByRole("alert")
      .filter({ hasText: "OPENAI_API_KEY" })
      .waitFor();
  }
  if (!config.ai) {
    await page.route("**/api/resources/*", async (route) => {
      const request = route.request();
      if (
        request.method() === "PATCH" &&
        request.postDataJSON()?.data?.voiceAutoSend !== undefined
      )
        await route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({
            error: "Preference save rejected for rollback test.",
          }),
        });
      else await route.continue();
    });
    await page.getByLabel("Send after speaking").click();
    await expect(
      page
        .getByRole("status")
        .filter({ hasText: "Preference save rejected for rollback test." }),
    ).toBeVisible();
    await expect(page.getByLabel("Send after speaking")).toBeChecked();
    const saved = await (await ctx.request.get(base + "/api/state")).json();
    assert.equal(
      saved.items.find((x) => x.kind === "preferences").data.voiceAutoSend,
      true,
    );
  }
  console.log(
    "PASS: microphone UI wiring (stubbed recognition), editable dictation, opt-in auto-send to the real backend, and rollback after a rejected preference save",
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS: practical tool mobile layout and no browser runtime errors",
  );
} finally {
  await browser.close();
}
