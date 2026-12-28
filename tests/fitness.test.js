import test from "node:test";
import assert from "node:assert/strict";
import { fresh, advance, record, streak, exercises } from "../src/progress.js";
import { phase, counter } from "../src/tracking/movement.js";

test("Only one reward per day, no penalty on the day after completion", () => {
  const s = fresh(100);
  for (const d of [100, 101]) {
    advance(s, d);
    exercises.forEach(({ goal }, i) => {
      for (let n = 0; n <= goal; n++) record(s, i);
    });
  }
  assert.equal(s.level, 3);
  assert.equal(streak(s), 2);
  advance(s, 103);
  assert.equal(s.level, 2);
  assert.equal(streak(s), 0);
  advance(s, 110);
  assert.equal(s.level, 1);
  assert.deepEqual(s.counts, [0, 0, 0]);
});
test("Rep counter rejects partial movement, interruptions and held poses", () => {
  const count = counter();
  let t = 0;
  function hold(pose) {
    count(pose, (t += 100));
    return count(pose, (t += 100));
  }
  assert.equal(hold("active"), false);
  hold("ready");
  hold("active");
  t += 1000;
  assert.equal(hold("ready"), false);
  hold("active");
  assert.equal(hold("ready"), true);
  assert.equal(hold("ready"), false);
});
function pose(map) {
  const points = [];
  for (const [index, [x, y]] of Object.entries(map))
    points[index] = { x, y, inside: true, visibility: 1 };
  return points;
}
test("Bent knees, plank elbow bends and wide overhead jacks", () => {
  const squat = pose({ 11: [1, 1], 23: [1, 3], 25: [3, 3], 27: [3, 5] });
  assert.equal(phase(squat, 0), "active");
  squat[25].visibility = 0.2;
  assert.equal(phase(squat, 0), "missing");
  assert.equal(
    phase(
      pose({ 11: [3, 2], 13: [4, 2], 15: [4, 3], 23: [6, 2], 27: [9, 2] }),
      1,
    ),
    "active",
  );
  assert.equal(
    phase(
      pose({
        11: [3, 3],
        12: [5, 3],
        15: [2, 1],
        16: [6, 1],
        23: [3, 6],
        24: [5, 6],
        27: [1, 9],
        28: [7, 9],
      }),
      2,
    ),
    "active",
  );
});
