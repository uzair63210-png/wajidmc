import { chromium } from "playwright-core";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on("pageerror", console.error);
page.on("console", (msg) => {
  if (msg.type() === "error") console.log(msg.text());
});
await page.goto("http://localhost:4173");
await page.waitForTimeout(500);
await page.screenshot({ path: "/tmp/home.png" });
await page.setViewportSize({ width: 390, height: 845 });
await page.screenshot({ path: "/tmp/mobile.png" });
await page.click("#start");
await page.click("#enable");
await page.waitForFunction(() =>
  document.querySelector("#status").textContent.includes("Show your full body"),
);
console.log(
  await page.locator("#status").innerText(),
  await page.locator("video").boundingBox(),
);
await page.keyboard.press("Escape");
await page.context().clearPermissions();
await page.addInitScript(
  () =>
    (navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("denied", "NotAllowedError");
    }),
);
await page.reload();
await page.click("#start");
await page.click("#enable");
await page.getByText(/Allow camera access/).waitFor();
await page.click("#enable");
await page.getByText(/Allow camera access/).waitFor();
await browser.close();
