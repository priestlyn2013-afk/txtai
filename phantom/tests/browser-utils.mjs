import { chromium } from "@playwright/test";
import Chromium, { inflate } from "@sparticuz/chromium";
import path from "node:path";
export async function launchBrowser() {
  await inflate(
    path.join(
      process.cwd(),
      "node_modules/@sparticuz/chromium/bin/al2023.tar.br",
    ),
  );
  process.env.LD_LIBRARY_PATH =
    "/tmp/al2023/lib" +
    (process.env.LD_LIBRARY_PATH ? ":" + process.env.LD_LIBRARY_PATH : "");
  return chromium.launch({
    executablePath: await Chromium.executablePath(),
    args: Chromium.args.filter((a) => !a.includes("disable-web-security")),
    headless: true,
  });
}
export const base = process.env.TEST_URL || "http://localhost:3000";
