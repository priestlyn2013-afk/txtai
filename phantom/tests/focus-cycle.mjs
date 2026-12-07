import assert from "node:assert/strict";
import { expect } from "@playwright/test";
import { launchBrowser, base } from "./browser-utils.mjs";
const browser = await launchBrowser(),
  ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }),
  page = await ctx.newPage();
try {
  await page.goto(base + "/#focus");
  await page
    .getByRole("heading", { name: "Work. Rest. Return with intention." })
    .waitFor();
  await page.getByLabel("Work (minutes)", { exact: true }).fill("1");
  await page.getByLabel("Break (minutes)", { exact: true }).fill("1");
  await page
    .getByLabel("Choose a daily objective (optional)")
    .selectOption({ index: 1 });
  await page
    .getByRole("button", { name: "Begin focus session", exact: true })
    .click();
  await page.getByText("IN FOCUS", { exact: true }).waitFor();
  let state = await (await ctx.request.get(base + "/api/state")).json(),
    active = state.items.find(
      (x) => x.kind === "focus_sessions" && x.data.status === "running",
    );
  const id = active.id;
  assert.ok(active.data.taskId);
  await page
    .locator(".sidebar")
    .getByRole("button", { name: "Notes", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Return to active focus timer" })
    .waitFor();
  console.log(
    "Started real one-minute work interval, navigated away; waiting for actual server deadline.",
  );
  await expect(page.locator(".focus-dock")).toContainText("Break", {
    timeout: 75000,
  });
  state = await (await ctx.request.get(base + "/api/state")).json();
  active = state.items.find((x) => x.id === id);
  assert.equal(active.data.phase, "break");
  assert.equal(active.data.workElapsed, 60);
  await page
    .getByRole("button", { name: "Return to active focus timer" })
    .click();
  await page.getByText("IN BREAK", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByText("PAUSED", { exact: true }).waitFor();
  state = await (await ctx.request.get(base + "/api/state")).json();
  const paused = state.items.find((x) => x.id === id).data.remaining;
  await page.waitForTimeout(1100);
  await page.reload();
  await page.getByText("PAUSED", { exact: true }).waitFor();
  state = await (await ctx.request.get(base + "/api/state")).json();
  assert.equal(state.items.find((x) => x.id === id).data.remaining, paused);
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  console.log(
    "Automatic break began correctly. Pause/reload kept rest time stable; waiting for actual break deadline.",
  );
  await page
    .getByText("BREAK COMPLETE", { exact: true })
    .waitFor({ timeout: 75000 });
  await expect(
    page.getByRole("button", { name: "Start next work interval", exact: true }),
  ).toBeVisible();
  state = await (await ctx.request.get(base + "/api/state")).json();
  assert.equal(
    state.items.find((x) => x.id === id).data.phase,
    "break",
    "work must never restart without confirmation",
  );
  await page
    .getByRole("button", { name: "Complete session", exact: true })
    .click();
  await page.getByText("READY WHEN YOU ARE", { exact: true }).waitFor();
  state = await (await ctx.request.get(base + "/api/state")).json();
  const finished = state.items.find((x) => x.id === id);
  assert.equal(finished.data.status, "completed");
  assert.equal(
    finished.data.elapsed,
    60,
    "a one-minute break must not inflate the one minute of work",
  );
  console.log(
    "PASS: real-time work → automatic break across navigation → break pause/reload/resume → break completion → saved exactly 60 work seconds, excluding all rest time.",
  );
} finally {
  await browser.close();
}
