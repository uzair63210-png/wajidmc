import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdirSync, mkdtempSync } from "node:fs";
process.env.HOST = "127.0.0.1";
process.env.PORT = "0";
mkdirSync("../scratch", { recursive: true });
process.env.ASCEND_DATA = mkdtempSync("../scratch/combat-");
const { server } = await import("../server/start.js");
await once(server, "listening");
const url = "http://127.0.0.1:" + server.address().port;
let browser;
try {
  browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: [
      "--no-sandbox",
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  });
  const errors = [];
  async function player() {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(14000);
    // Exercise real video, camera loop, phase recognition and server. Replace
    // only landmark inference so each player can repeat a deterministic pose.
    await page.route("**/vision_bundle-*.js", (r) =>
      r.fulfill({
        contentType: "text/javascript",
        body: `
   export const FilesetResolver={forVisionTasks:async()=>({})}
   export const PoseLandmarker={createFromOptions:async()=>({
     close(){},detectForVideo(){
       const points=Array.from({length:33},()=>({x:.5,y:.4,visibility:1}))
       points[11].y=.15; points[23].y=.46;points[25].y=.66;points[27].y=.9;
       if(window.bent){points[23].x=.3;points[23].y=.65}
       return {landmarks:[points]}
     }
   })}`,
      }),
    );
    await page.goto(url);
    await page.click('nav [data-page="8"]');
    await page.waitForSelector(".duel-actions button");
    return page;
  }
  const [a, b] = await Promise.all([player(), player()]);
  const act = (p, text) =>
    p.getByRole("button", { name: text, exact: true }).click();
  await a.screenshot({ path: "../scratch/combat-lobby.png" });
  for (const p of [a, b]) await act(p, "Find random opponent");
  await a.locator("form input").fill("<b>Good luck</b>");
  await act(a, "Send");
  await b.locator("[role=log]").getByText("<b>Good luck</b>").waitFor();
  assert.equal(await b.locator("[role=log] b").count(), 0);
  await act(b, "Mute");
  assert.equal(await b.locator("[role=log] p").count(), 0);
  await act(b, "Unmute");
  for (const p of [a, b]) await act(p, "Enable camera & ready up");
  await a.getByText(/Live ·/).waitFor();
  await a.waitForTimeout(1000);
  for (let rep = 1; rep <= 2; rep++) {
    await a.evaluate(() => (window.bent = true));
    await a.waitForTimeout(850);
    await a.evaluate(() => (window.bent = false));
    await b.waitForFunction(
      (n) =>
        document.querySelector(".scoreboard div:last-child b").textContent ===
        String(n),
      rep,
    );
    await a.waitForTimeout(500);
  }
  await a.screenshot({ path: "../scratch/combat-live.png" });
  await a.getByText("Victory · +10 points").waitFor({ timeout: 35000 });
  await b.getByText("Rival wins").waitFor();
  assert.equal(await a.locator(".wallet").textContent(), "10 points");
  assert.equal(await a.locator("video").evaluate((v) => v.srcObject), null);
  await act(b, "Request rematch");
  await act(a, "Accept rematch");
  for (const p of [a, b]) {
    await p.getByText("Enable camera & ready up").waitFor();
    assert.equal(await p.locator(".scoreboard b").first().textContent(), "0");
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  }
  await act(b, "Block & leave");
  await a.getByText("Your rival left").waitFor();
  await a.reload();
  await a.click('nav [data-page="8"]');
  await a.getByText("10 points", { exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Two-player match, chat, camera reps, points, rematch and block passed",
  );
} finally {
  await browser?.close();
  server.close();
}
