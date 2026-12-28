import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.setDefaultTimeout(10000);
  await page.goto("http://localhost:4173");
  await page.click(".plan-link");
  await page.selectOption("[name=goal]", "Strength");
  await page.check("[value=Dumbbells]");
  await page.check('[value="Jumping or impact"]');
  await page.click(".preferences button");
  assert.equal(await page.locator(".agenda article").count(), 7);
  assert.equal(await page.locator("[data-guide=jack]").count(), 0);
  await page.click("[data-guide=squat]");
  await page.waitForSelector(".controls:not([hidden])");
  await page.selectOption("[aria-label=Coach]", "Female");
  await page.locator("[aria-label=Rotate]").fill("60");
  await page.click(".speed");
  await page.screenshot({ path: "/tmp/trainer-live.png" });
  await page.click("#directory");
  await page.waitForSelector("summary");
  assert.equal(await page.locator("summary").count(), 895);
  await page.fill("input[type=search]", "barbell squat");
  await page.locator("summary").first().click();
  assert((await page.locator("details[open] li").count()) > 0);
  await page.reload();
  await page.click('[data-page="4"]');
  assert.equal(await page.locator(".agenda article").count(), 7);
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
