import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 375, height: 850 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(12000);
  page.on("pageerror", console.error);
  await page.goto("http://localhost:4173");
  const open = () => page.click('[data-page="3"]');
  await open();
  await page.click(".plain");
  const choices = page.locator(".choices button");
  assert.equal(await choices.count(), 4);
  await page.click("#edit");
  await page.check('input[value="Dumbbells"]');
  await page.click(".setup .primary");
  await page.reload();
  await open();
  assert.equal(await choices.count(), 6);
  await page.click("#filter");
  assert.equal(await choices.count(), 8);
  await page.evaluate(() => {
    const sheet = document.createElement("canvas");
    sheet.id = "sheet";
    sheet.style.cssText =
      "position:static;transform:none;width:800px;background:#15243b";
    sheet.width = 800;
    sheet.height = 350;
    document.body.append(sheet);
  });
  for (let i = 0; i < 8; i++) {
    await choices.nth(i).click();
    await page.locator(".playback input").fill("1000");
    await page.evaluate((i) => {
      const canvas = document.querySelector(".stage canvas");
      document
        .querySelector("#sheet")
        .getContext("2d")
        .drawImage(canvas, (i % 4) * 200, Math.floor(i / 4) * 175, 200, 175);
    }, i);
  }
  await page.locator("#sheet").screenshot({ path: "/tmp/poses.png" });
  await page.evaluate(() => document.querySelector("#sheet").remove());
  await page.click(".playback button:first-child");
  await page.waitForFunction(
    () => Number(document.querySelector(".playback input").value) < 900,
  );
  await page.click(".playback button:first-child");
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  await page.screenshot({ path: "/tmp/lesson.png" });
  await choices.first().click();
  await page.click(".lesson .primary");
  assert(await page.locator("#enable").isVisible());
} finally {
  await browser.close();
}
