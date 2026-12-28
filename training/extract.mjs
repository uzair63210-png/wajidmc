import { chromium } from "playwright-core";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { schema, measure, summarize } from "./inference.js";

const [, , manifest, output] = process.argv;
const { samples, provenance } = JSON.parse(readFileSync(manifest));
if (!provenance?.license || !provenance?.source || !provenance?.version)
  throw Error("Missing source, version or license");
const digest = (data) => createHash("sha256").update(data).digest("hex");
const model = resolve("public/pose.task");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium",
});
try {
  const page = await browser.newPage();
  // Serve only local, pinned model assets from memory. No camera, network or output frames.
  await page.route("**/*", (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/")
      return route.fulfill({
        contentType: "text/html",
        body: "<title>Local pose extractor</title>",
      });
    if (path === "/vision.mjs")
      return route.fulfill({
        contentType: "application/javascript",
        path: resolve("node_modules/@mediapipe/tasks-vision/vision_bundle.mjs"),
      });
    if (path === "/pose.task") return route.fulfill({ path: model });
    if (/^\/wasm\/[a-z0-9_]+\.(js|wasm)$/.test(path))
      return route.fulfill({ path: resolve("public" + path) });
    return route.abort();
  });
  await page.goto("http://localhost/");
  await page.evaluate(async () => {
    const { FilesetResolver, PoseLandmarker } = await import("/vision.mjs");
    const files = await FilesetResolver.forVisionTasks("/wasm");
    // Image mode keeps clips independent; no temporal state survives between subjects.
    window.detector = await PoseLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: "/pose.task" },
      runningMode: "IMAGE",
    });
  });
  const rows = [];
  for (const { file, ...metadata } of samples) {
    const path = resolve(dirname(manifest), file);
    const hash = digest(readFileSync(path));
    const pixels = execFileSync(
      "ffmpeg",
      [
        "-nostdin",
        "-v",
        "error",
        "-protocol_whitelist",
        "file,pipe",
        "-i",
        path,
        "-vf",
        "fps=12,scale=320:320:force_original_aspect_ratio=decrease,pad=320:320:(ow-iw)/2:(oh-ih)/2",
        "-pix_fmt",
        "rgba",
        "-f",
        "rawvideo",
        "pipe:1",
      ],
      { maxBuffer: 64 * 1024 * 1024 },
    );
    const frames = [],
      size = 320 * 320 * 4;
    for (let offset = 0; offset < pixels.length; offset += size) {
      const points = await page.evaluate(
        (encoded) => {
          const bytes = Uint8ClampedArray.from(atob(encoded), (s) =>
            s.charCodeAt(0),
          );
          const frame = new ImageData(bytes, 320, 320);
          return (window.detector.detect(frame).landmarks[0] ?? []).map(
            ({ x, y, visibility }) => ({
              x: x * 320,
              y: y * 320,
              visibility,
              inside: x > 0 && y > 0 && x < 1 && y < 1,
            }),
          );
        },
        pixels.subarray(offset, offset + size).toString("base64"),
      );
      frames.push(measure(metadata.exercise, points));
    }
    if (!summarize(frames))
      throw Error("Insufficient visible frames in " + file);
    rows.push({ ...metadata, hash, frames });
  }
  writeFileSync(
    output,
    JSON.stringify({
      schema,
      source: "video",
      provenance: { ...provenance, poseSHA256: digest(readFileSync(model)) },
      samples: rows,
    }),
  );
} finally {
  await browser.close();
}
