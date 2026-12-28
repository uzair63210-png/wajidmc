import assert from "node:assert/strict";
import test from "node:test";
import model from "../src/practice/model.json" with { type: "json" };
import { features, isHold, moves, predict } from "../src/practice/features.js";
import { session } from "../src/practice/recognition.js";
import { sample } from "../training/recognition/simulate.mjs";

test("New simulated body profile completes twenty dynamic exercises and times five holds", () => {
  for (const id of Object.keys(moves)) {
    const update = session(id);
    let result;
    const sequence = sample(id, 102, 2, 0);
    for (const [i, values] of sequence.entries())
      result = update(values, i * 100, values[2] > 0.5 ? 2 : 0.6);
    assert.equal(result.seen, id);
    if (isHold(id)) {
      assert.equal(result.held, 600);
      assert.equal(result.reps, 0);
    } else assert.equal(result.reps, 1, id);
  }
});
test("Idle and mismatched poses cannot complete a set", () => {
  const run = session("squat");
  assert.equal(predict(model, sample("idle", 105, 3)), "idle");
  assert.equal(features([]), null);
  for (const [i, x] of sample("push", 105, 3).entries())
    assert.equal(run(x, 100 * i).reps, 0);
});
test("Camera interruption pauses the hold until fresh observations arrive", () => {
  const run = session("tee");
  const frames = sample("tee", 105, 3);
  const held = frames.map((x, i) => run(x, i * 100)).at(-1).held;
  assert(held > 0);
  assert.equal(run(null, 2100).held, held);
  assert.equal(run(frames[0], 8000).held, held);
  assert.equal(run(frames[1], 8100).seen, null);
});

test("Supine exercises sharing starting positions need the correct motion", () => {
  for (const [target, other] of [
    ["crunch", "bridge"],
    ["bridge", "crunch"],
    ["legraise", "floorpress"],
    ["floorpress", "crunch"],
    ["overhead", "kickback"],
    ["split", "squat"],
  ]) {
    const update = session(target);
    for (const [i, m] of sample(other, 103, 2, 0).entries())
      assert.equal(update(m, i * 100).reps, 0, target);
  }
});
test("A dynamic rep interrupted by missing landmarks cannot count", () => {
  const update = session("legraise");
  for (const [i, m] of sample("legraise", 106, 2, 0).entries())
    assert.equal(update(i === 12 ? null : m, i * 100).reps, 0);
});
test("A seated wall hold does not advance boat or reverse plank time", () => {
  for (const id of ["boat", "reverse"]) {
    const update = session(id);
    for (const [i, m] of sample("wall", 105, 3).entries())
      assert.equal(update(m, 100 * i).held, 0);
  }
});
