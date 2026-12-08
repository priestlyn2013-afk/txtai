import assert from "node:assert/strict";
import fs from "node:fs";
import { launchBrowser, base } from "./browser-utils.mjs";
const browser = await launchBrowser();
const context = await browser.newContext({
  viewport: { width: 1440, height: 1100 },
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
try {
  await page.goto(base);
  await page.getByRole("heading", { name: /Good.*Learner/ }).waitFor();
  assert.equal(
    (await context.request.get(base + "/art/phantom-hero.jpg")).status(),
    200,
  );
  assert.equal(await page.locator(".brand .phantom-sigil").count(), 1);
  assert.equal(await page.locator(".koji-portrait").count(), 1);
  const before = await page.locator(".daily-ring").getAttribute("aria-label");
  await page.locator(".objectives .checkbox").first().click();
  await page.waitForFunction(
    (before) =>
      document.querySelector(".daily-ring")?.getAttribute("aria-label") !==
      before,
    before,
  );
  const after = await page.locator(".daily-ring").getAttribute("aria-label");
  await page.reload();
  await page.getByRole("heading", { name: /Good.*Learner/ }).waitFor();
  assert.equal(
    await page.locator(".daily-ring").getAttribute("aria-label"),
    after,
  );
  assert.equal(await page.locator(".week-column").count(), 7);
  assert.equal(
    await page
      .locator(".week-bar-track > span")
      .evaluateAll((bars) => bars.every((b) => b.style.height === "0%")),
    true,
    "New accounts must not have fabricated focus activity",
  );
  console.log(
    "PASS: original identity assets, objective ring updates and persists, seven-day chart starts honestly empty",
  );
  fs.mkdirSync(".data", { recursive: true });
  await page.screenshot({ path: ".data/redesign-desktop.png", fullPage: true });
  for (const width of [320, 360, 390, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    for (const dest of ["dashboard", "focus", "academy"]) {
      await page.evaluate((dest) => (location.hash = dest), dest);
      await page.waitForTimeout(180);
      const sizes = await page.evaluate(() => ({
        width: innerWidth,
        scroll: document.documentElement.scrollWidth,
      }));
      assert.ok(
        sizes.scroll <= sizes.width,
        `${dest} overflows at ${width}: ${JSON.stringify(sizes)}`,
      );
    }
  }
  console.log("PASS: dashboard, circular timer and academy fit 320–1440px");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => (location.hash = "dashboard"));
  await page.waitForTimeout(200);
  await page.screenshot({ path: ".data/redesign-mobile.png", fullPage: true });
  await page
    .locator(".mobile-nav")
    .getByRole("button", { name: "focus", exact: true })
    .click();
  await page.getByText("READY WHEN YOU ARE", { exact: true }).waitFor();
  await page.screenshot({ path: ".data/redesign-focus.png", fullPage: true });
  const start = await page
    .getByRole("button", { name: "Begin focus session" })
    .boundingBox();
  const nav = await page.locator(".mobile-nav").boundingBox();
  assert.ok(
    start.y + start.height < nav.y,
    "Focus start control should be above the floating navigation without scrolling",
  );
  assert.equal(errors.length, 0, errors.join("\n"));
  console.log(
    "PASS: mobile focus start is above navigation; no browser runtime errors",
  );
} finally {
  await context.close();
  await browser.close();
}
