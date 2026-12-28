import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { classify, movements, schema } from "./inference.js";
// Generated joint measurements for pipeline checks. No human videos or accuracy claims.
const samples = [];
for (const [exercise, error] of Object.entries(movements)) {
  for (let person = 0; person < 12; person++) {
    for (const label of ["ok", error]) {
      const frames = Array.from({ length: 24 }, (_, i) => {
        const t = (1 - Math.cos((i * 2 * Math.PI) / 23)) / 2;
        const noise = Math.sin(person + i) * 0.05;
        const wrong = label !== "ok";
        if (exercise === "jack")
          return [-1.5 + t * (wrong ? 1.3 : 2.6) + noise, 0.8 + t * 1.1];
        if (exercise === "push")
          return [170 - t * 75 + noise, 175 - (wrong ? 45 : 5) * t + noise];
        return [170 - (wrong ? 30 : 80) * t + noise, 170 - 75 * t];
      });
      samples.push({
        subject: "fixture-" + person,
        split: person < 8 ? "train" : "test",
        exercise,
        label,
        frames,
        hash: exercise + person + label,
      });
    }
  }
}
mkdirSync("training/outputs", { recursive: true });
const save = () =>
  writeFileSync(
    "training/outputs/fixture.json",
    JSON.stringify({
      source: "synthetic",
      schema,
      samples,
      provenance: { source: "training/smoke.mjs", version: "1" },
    }),
  );
function train() {
  return execFileSync(
    process.execPath,
    [
      "training/train.mjs",
      "training/outputs/fixture.json",
      "training/outputs/test-model.json",
    ],
    { stdio: "pipe" },
  ).toString();
}
save();
console.log(train());
const bundle = JSON.parse(readFileSync("training/outputs/test-model.json"));
for (const model of bundle.models) {
  assert.equal(model.metrics.confusion.fp + model.metrics.confusion.fn, 0);
  assert.equal(classify(model, model.exercise, [null]), null);
}
samples.at(-1).subject = "fixture-0";
save();
assert.throws(train, /Subject leakage/);
samples.at(-1).subject = "fixture-11";
save();
