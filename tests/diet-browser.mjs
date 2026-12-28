import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 820 } });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const external = [];
  page.on("request", (r) => {
    if (r.url().startsWith("http") && new URL(r.url()).hostname !== "localhost")
      external.push(r.url());
  });
  await page.goto(process.env.APP_URL ?? "http://localhost:4173");
  const diet = () => page.click('[data-page="5"]');
  await diet();
  await page.click(".add");
  if (process.argv[2]) {
    await page.setInputFiles('[aria-label="Photo file"]', process.argv[2]);
    await page.locator(".suggestions button").first().click({ timeout: 30000 });
    assert(await page.inputValue("#dish"));
    assert.equal(await page.locator(".ingredient").count(), 0);
  }
  await page.fill("#dish", "Test recipe");
  for (const [term, grams] of [
    ["bananas raw", 200],
    ["olive oil", 10],
  ]) {
    await page.fill("#search", term);
    await page.locator(".matches button").first().click();
    await page.locator(".ingredient input").last().fill(String(grams));
  }
  await page.fill('[aria-label="Servings made"]', "4");
  await page.fill('[aria-label="Servings eaten"]', "1.5");
  assert.equal(
    await page.locator(".metrics strong").first().textContent(),
    "100 kcal",
  );
  await page.click(".recipe .primary");
  await page.click("#goals");
  await page.locator(".diet form input").first().fill("2100");
  await page.click(".diet form .primary");
  await page.reload();
  await diet();
  assert.equal(
    await page.locator(".entry strong").textContent(),
    "Test recipe",
  );
  assert.equal(
    await page.locator(".metrics progress").getAttribute("max"),
    "2100",
  );
  assert.equal(
    await page.evaluate(() =>
      localStorage.getItem("ascend-diet-v1").includes("base64"),
    ),
    false,
  );
  await page.click(".entry button:first-child");
  await page.fill('[aria-label="Servings eaten"]', "1");
  await page.click(".recipe .primary");
  assert.equal(
    await page.locator(".metrics strong").first().textContent(),
    "67 kcal",
  );
  await page.click(".entry .link");
  await page.click(".entry .link");
  assert.equal(await page.locator(".entry").count(), 0);
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  await page.click('[data-page="3"]');
  await page.click("#practice");
  assert.equal(await page.locator("#practice-move option").count(), 31);
  await page.click(".practice .primary");
  await page.waitForFunction(
    () => document.querySelector(".practice video").srcObject?.active,
  );
  const track = await page.evaluateHandle(
    () => document.querySelector(".practice video").srcObject.getTracks()[0],
  );
  await diet();
  assert.equal(await track.evaluate((t) => t.readyState), "ended");
  assert.deepEqual(external, []);
  assert.deepEqual(errors, []);
  console.log(
    "Diary, nutrition, camera cleanup and local-only requests passed",
  );
} finally {
  await browser.close();
}
