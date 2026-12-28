import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright-core";
const server = await createServer({
  server: { host: "127.0.0.1", port: 0 },
  logLevel: "error",
});
await server.listen();
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium",
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  });
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(server.resolvedUrls.local[0]);
  await page.evaluate(async () => {
    const { practice } = await import("/src/practice/index.js");
    window.stopPractice = practice(document.querySelector("main"));
  });
  const ui = page.locator(".practice");
  await ui.locator("select").selectOption("wall");
  await ui.locator("button").click();
  await ui.getByText(/Step into view/).waitFor({ timeout: 25000 });
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  assert.equal(
    await ui.locator("video").evaluate((v) => v.srcObject.active),
    true,
  );
  await page.evaluate(() => {
    const stream = document.querySelector(".practice video").srcObject;
    window.stopPractice();
    if (stream.active) throw Error("Still recording");
  });
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.close();
}
