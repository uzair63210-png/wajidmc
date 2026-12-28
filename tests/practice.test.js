import assert from "node:assert/strict";
import test from "node:test";
import model from "../src/practice/model.json" with { type: "json" };
import { features, isHold, moves, predict } from "../src/practice/features.js";
import { session } from "../src/practice/recognition.js";
import { sample } from "../training/recognition/simulate.mjs";

test("New simulated body profile completes six dynamic exercises and times three holds", () => {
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
