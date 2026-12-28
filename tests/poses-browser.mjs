import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";
const server = await createServer({
  server: { port: 0, host: "127.0.0.1" },
  logLevel: "error",
});
await server.listen();
let browser;
try {
  browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
  });
  const page = await browser.newPage({
    viewport: { width: 960, height: 1100 },
  });
  await page.goto(server.resolvedUrls.local[0]);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.evaluate(async () => {
    const { createRig } = await import("/src/trainer/rig.js");
    const { moves } = await import("/src/practice/features.js");
    const { animated } = await import("/src/trainer/rig/animated.js");
    const sheet = document.createElement("canvas");
    sheet.width = 960;
    sheet.height = 1100;
    const ctx = sheet.getContext("2d");
    ctx.fillStyle = "#10203a";
    ctx.fillRect(0, 0, 960, 1100);
    ctx.fillStyle = "#fff";
    ctx.font = "13px sans-serif";
    const canvas = document.createElement("canvas");
    canvas.width = 360;
    canvas.height = 310;
    for (const [i, id] of Object.keys(moves).entries()) {
      if (!animated.includes(id)) throw Error("Missing " + id);
      const x = (i % 5) * 192,
        y = Math.floor(i / 5) * 157;
      const rig = createRig(canvas, id);
      rig.draw(1);
      ctx.drawImage(canvas, x + 12, y, 168, 144);
      ctx.fillText(moves[id][0], x + 10, y + 153);
      rig.dispose();
    }
    document.body.replaceChildren(sheet);
    sheet.style.cssText =
      "position:static;transform:none;width:960px;height:1100px";
  });
  await page
    .locator("canvas")
    .screenshot({ path: process.env.SHEET ?? "../scratch/poses.png" });
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.close();
}
