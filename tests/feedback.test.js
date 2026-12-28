import test from "node:test";
import assert from "node:assert/strict";
import { coach, inspect } from "../src/tracking/feedback.js";
function joints(map) {
  const points = [];
  for (const [i, [x, y]] of Object.entries(map))
    points[i] = { x, y, inside: true, visibility: 1 };
  return points;
}
test("Low confidence resets coaching and sustained misalignment triggers feedback", () => {
  const p = joints({
    11: [10, 20],
    13: [20, 20],
    15: [20, 30],
    23: [40, 40],
    27: [90, 20],
  });
  const check = coach(1);
  assert(!check(p, 0).issue);
  assert.match(check(p, 400).issue, /hips/);
  p[23].visibility = 0.2;
  assert.deepEqual(inspect(p, 1), { position: 0, pose: "missing" });
});
test("Incomplete squat cues wait for the return", () => {
  const check = coach(0);
  const p = joints({ 11: [40, 10], 23: [40, 40], 25: [40, 70], 27: [40, 100] });
  check(p, 0);
  p[23].x = 15;
  assert(!check(p, 300).issue);
  p[23].x = 40;
  assert.match(check(p, 600).issue, /squat/);
  assert(!check(p, 3000).issue);
});
