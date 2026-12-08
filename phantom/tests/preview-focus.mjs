import assert from "node:assert/strict";
import { expect } from "@playwright/test";
import { launchBrowser, base } from "./browser-utils.mjs";
const browser = await launchBrowser();
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
});
const page = await context.newPage();
try {
  await page.goto(base + "/#focus");
  await page
    .getByRole("button", { name: "Begin focus session", exact: true })
    .waitFor();
  // Reject a start deliberately: error must remain readable at the timer.
  await page.route("**/api/focus", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({
        error: "Timer test: temporarily unavailable. Please retry.",
      }),
    }),
  );
  await page
    .getByRole("button", { name: "Begin focus session", exact: true })
    .click();
  await expect(page.locator('.timer-panel [role="alert"]')).toContainText(
    "temporarily unavailable",
  );
  await expect(
    page.getByRole("button", { name: "Begin focus session", exact: true }),
  ).toBeEnabled();
  await page.unroute("**/api/focus");
  const sandbox = process.env.E2B_SANDBOX_ID;
  if (!sandbox)
    throw new Error("This preview regression requires E2B_SANDBOX_ID");
  const origin = `https://${process.env.PORT || "3000"}-${sandbox}.e2b.app`;
  // Act as the reverse proxy: the browser remains same-origin while the
  // upstream receives an external Origin and an internal Host. These calls
  // hit the real API; only the network header translation is simulated.
  await page.route("**/api/**", async (route) => {
    const response = await context.request.fetch(route.request(), {
      headers: {
        ...route.request().headers(),
        Origin: origin,
        "X-Forwarded-Host": new URL(origin).host,
        "X-Forwarded-Proto": "https",
      },
    });
    await route.fulfill({ response });
  });
  await page
    .getByRole("button", { name: "Begin focus session", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Pause", exact: true }),
  ).toBeVisible();
  assert.equal(await page.locator('.timer-panel [role="alert"]').count(), 0);
  const initial = await page.locator(".timer-digits").innerText();
  await expect(page.locator(".timer-digits")).not.toHaveText(initial, {
    timeout: 6000,
  });
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Resume", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Resume", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  await page
    .getByRole("button", { name: "Complete session", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Begin focus session", exact: true }),
  ).toBeVisible();
  const blocked = await context.request.post(base + "/api/focus", {
    headers: {
      Origin: "https://attacker.example",
      "X-Forwarded-Host": new URL(origin).host,
    },
    data: { action: "start", minutes: 1 },
  });
  assert.equal(
    blocked.status(),
    401,
    "Forwarded headers must not authorize a foreign origin",
  );
  assert.match((await blocked.json()).error, /Cross-origin/);
  console.log(
    "PASS: inline error/retry; external-preview Origin starts and counts down; pause/reload/resume/finish; foreign origins still blocked",
  );
} finally {
  await context.close();
  await browser.close();
}
