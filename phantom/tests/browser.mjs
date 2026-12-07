import { chromium } from "@playwright/test";
import Chromium, { inflate } from "@sparticuz/chromium";
import path from "node:path";
import assert from "node:assert/strict";
import fs from "node:fs";
// Sandbox Chromium is delivered through npm (no browser CDN required).
await inflate(
  path.join(
    process.cwd(),
    "node_modules/@sparticuz/chromium/bin/al2023.tar.br",
  ),
);
process.env.LD_LIBRARY_PATH =
  "/tmp/al2023/lib" +
  (process.env.LD_LIBRARY_PATH ? ":" + process.env.LD_LIBRARY_PATH : "");
const browser = await chromium.launch({
  executablePath: await Chromium.executablePath(),
  args: Chromium.args.filter((a) => !a.includes("disable-web-security")),
  headless: true,
});
const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  }),
  page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const base = process.env.TEST_URL || "http://localhost:3000";
try {
  await page.goto(base);
  await page.getByRole("heading", { name: /Good.*Learner/ }).waitFor();
  assert.match(await page.title(), /PHANTOM/);
  await page
    .getByRole("button", { name: "Create a note", exact: false })
    .last()
    .click();
  await page
    .getByLabel("Title", { exact: true })
    .fill("Browser persistence check");
  await page
    .getByLabel("Content · Markdown headings supported")
    .fill("An idea saved from a real browser.");
  await page.getByRole("button", { name: "Save note", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "note saved" }).waitFor();
  await page.reload();
  await page.getByRole("heading", { name: /Good.*Learner/ }).waitFor();
  await page.getByRole("button", { name: /Search anything/ }).click();
  await page
    .getByRole("textbox", { name: "Search all workspace resources" })
    .fill("Browser persistence");
  await page
    .getByRole("button", { name: /Browser persistence check notes/ })
    .click();
  assert.equal(
    await page.getByLabel("Content · Markdown headings supported").inputValue(),
    "An idea saved from a real browser.",
  );
  await page.getByLabel("Title", { exact: true }).fill("Edited in browser");
  await page.getByRole("button", { name: "Save note", exact: true }).click();
  await page.getByRole("status").filter({ hasText: "note saved" }).waitFor();
  console.log("PASS: note create, refresh persistence, global search, edit");
  const pdfPage = await context.newPage();
  await pdfPage.setContent(
    "<h1>Reading practice</h1><p>Photosynthesis captures light energy.</p>",
  );
  const pdfBytes = await pdfPage.pdf();
  await pdfPage.close();
  const uploaded = await context.request.post(base + "/api/upload", {
    multipart: {
      file: {
        name: "browser-reading.pdf",
        mimeType: "application/pdf",
        buffer: pdfBytes,
      },
    },
  });
  assert.equal(uploaded.status(), 201);
  assert.match(
    (await uploaded.json()).data.content,
    /Photosynthesis captures light energy/,
  );
  console.log("PASS: real PDF upload and text extraction");

  await page.goto(base + "/#assessment");
  await page.reload();
  await page
    .getByRole("heading", { name: "Find your starting point." })
    .waitFor();
  await page
    .locator(".assessment-card")
    .filter({ hasText: "Algebra foundations" })
    .getByRole("button", { name: "Begin" })
    .click();
  await page
    .locator(".quiz-question")
    .nth(0)
    .getByText("5", { exact: true })
    .click();
  await page
    .locator(".quiz-question")
    .nth(1)
    .getByText("To preserve equality", { exact: true })
    .click();
  await page
    .locator(".quiz-question")
    .nth(2)
    .getByText("7", { exact: true })
    .click();
  await page.getByRole("button", { name: "Submit assessment" }).click();
  await page.getByText("ASSESSMENT COMPLETE", { exact: true }).waitFor();
  assert.ok(await page.getByRole("heading", { name: "3 / 3" }).isVisible());
  console.log(
    "PASS: assessment submission, authoritative scoring and feedback",
  );
  await page
    .getByRole("button", { name: "Flashcards", exact: false })
    .first()
    .click();
  await page.getByRole("button", { name: /Review 3 due/ }).click();
  await page.getByRole("button", { name: "Reveal answer" }).click();
  await page.getByRole("button", { name: "Good Standard interval" }).click();
  await page.getByText("2 / 3", { exact: true }).waitFor();
  console.log("PASS: reveal and spaced-repetition review");
  await page
    .getByRole("button", { name: "Focus Center", exact: true })
    .first()
    .click();
  await page
    .getByPlaceholder("What will you give your attention to?")
    .fill("Browser focus test");
  await page.getByRole("button", { name: "Begin focus session" }).click();
  await page.getByText("IN FOCUS", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByText("PAUSED", { exact: true }).waitFor();
  await page.reload();
  await page.getByText("PAUSED", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  await page
    .getByRole("button", { name: "Complete session", exact: true })
    .click();
  await page.getByText("READY WHEN YOU ARE", { exact: true }).waitFor();
  console.log(
    "PASS: timer start, pause, reload persistence, resume and completion",
  );
  await page
    .getByRole("button", { name: "KOJI AI Tutor", exact: false })
    .first()
    .click();
  await page
    .getByRole("textbox", { name: "Message KOJI" })
    .fill("Explain equations to me.");
  await page.getByRole("button", { name: "Send message", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: "OPENAI_API_KEY" }).waitFor();
  assert.equal(
    await page.getByRole("textbox", { name: "Message KOJI" }).inputValue(),
    "Explain equations to me.",
  );
  console.log("PASS: honest unavailable-AI state preserves question");
  await page.goto(base + "/#dashboard");
  await page.reload();
  await page.getByRole("heading", { name: /Good.*Learner/ }).waitFor();
  fs.mkdirSync(".data", { recursive: true });
  await page.screenshot({ path: ".data/test-desktop.png", fullPage: true });
  assert.equal(errors.length, 0, errors.join("\n"));
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    deviceScaleFactor: 1,
    hasTouch: true,
  });
  const m = await mobile.newPage();
  await m.goto(base);
  await m.getByRole("heading", { name: /Good.*Learner/ }).waitFor();
  await m.screenshot({ path: ".data/test-mobile.png", fullPage: true });
  for (const dest of [
    "dashboard",
    "tutor",
    "academy",
    "reading",
    "intelligence",
    "assessment",
    "vault",
    "notes",
    "flashcards",
    "conversations",
    "documents",
    "focus",
    "plan",
    "goals",
    "habits",
    "development",
    "progress",
    "performance",
    "reports",
    "notifications",
    "profile",
    "settings",
    "help",
    "voice",
  ]) {
    await m.evaluate((dest) => {
      location.hash = dest;
    }, dest);
    await m.waitForTimeout(100);
    const sizes = await m.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      width: innerWidth,
    }));
    assert.ok(
      sizes.scroll <= sizes.width,
      `${dest} overflows mobile (${JSON.stringify(sizes)})`,
    );
  }
  await m.getByRole("button", { name: "More", exact: true }).click();
  assert.ok(await m.locator(".sidebar.open").isVisible());
  await m
    .locator(".sidebar")
    .getByRole("button", { name: "Notes", exact: true })
    .click();
  assert.ok(
    await m
      .getByRole("heading", { name: "Capture. Connect. Understand." })
      .isVisible(),
  );
  console.log("PASS: all 24 pages fit mobile width; drawer navigation works");
  console.log("PASS: no browser runtime errors");
  await m.setViewportSize({ width: 820, height: 1180 });
  for (const dest of [
    "dashboard",
    "tutor",
    "academy",
    "vault",
    "flashcards",
    "focus",
    "progress",
    "settings",
  ]) {
    await m.evaluate((dest) => {
      location.hash = dest;
    }, dest);
    await m.waitForTimeout(80);
    assert.ok(
      await m.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      dest + " overflows tablet",
    );
  }
  console.log("PASS: tablet layout overflow checks");
  await mobile.close();
} finally {
  await browser.close();
}
