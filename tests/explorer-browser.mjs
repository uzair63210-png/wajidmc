import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "warning") console.log(m.text().slice(0, 120));
  });
  page.setDefaultTimeout(15000);
  await page.goto(process.env.APP_URL ?? "http://localhost:4173");
  await page.click('[data-page="3"]');
  await page.click("#facial");
  const ready = () => page.waitForSelector(".stage .controls:not([hidden])");
  await ready();
  await page.locator(".playback input").fill("1000");
  await page.locator(".stage").screenshot({ path: "/tmp/face-preview.png" });
  await page.locator(".choices button").nth(2).click();
  await ready();
  await page.locator(".playback input").fill("1000");
  await page.locator(".stage").screenshot({ path: "/tmp/blink.png" });
  await page.click("#directory");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await page.selectOption('[aria-label="All muscles"]', "Rhomboids");
  await page.selectOption('[aria-label="All guides"]', "3D movement");
  await page.fill("input[type=search]", "seated cable rows");
  await page.locator("summary").first().click();
  await ready();
  await page.locator(".playback input").fill("1000");
  await page.locator(".guide-demo").screenshot({ path: "../scratch/row.png" });
  await page.click('.demo-tabs button:text("Hide")');
  assert.equal(await page.locator(".guide-demo canvas").count(), 0);
  await page.click('.demo-tabs button:text("Muscle map")');
  await ready();
  await page.locator(".stage").screenshot({ path: "/tmp/rhomboids.png" });
  assert((await page.locator(".substitutes button").count()) > 0);
  await page.click('.actions [data-page="6"]');
  assert.equal(await page.inputValue("#practice-move"), "seated");
  await page.click(".practice-demo summary");
  await ready();
  await page.selectOption("#practice-move", "superman");
  await ready();
  assert.equal(await page.locator(".practice-demo .playback").count(), 0);
  await page.click("main .directory");
  await page.click('.actions [data-page="7"]');
  assert.match(await page.textContent(".practice h2"), /Seated Cable Rows/);
  await page.click("main .directory");
  await page.locator(".substitutes button").first().click();
  await page.waitForFunction(
    () =>
      document.querySelector("details[open] summary")?.textContent !==
      "Seated Cable Rows",
  );
  await ready();
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
