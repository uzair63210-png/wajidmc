import { cpSync } from "node:fs";
// Keep the runtime and its WASM binaries on the same version.
cpSync("node_modules/@mediapipe/tasks-vision/wasm", "public/wasm", {
  recursive: true,
});
