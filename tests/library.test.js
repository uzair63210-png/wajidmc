import test from "node:test";
import assert from "node:assert/strict";
import catalog from "../public/catalog.json" with { type: "json" };
import neighbors from "../public/alternatives.json" with { type: "json" };
import { extra } from "../src/trainer/supplement.js";
import { annotate, focus } from "../src/trainer/anatomy.js";
import { moves } from "../src/practice/features.js";
import { snapshot, fit, matcher } from "../src/practice/personal.js";

const records = [...catalog, ...extra].map(annotate);
test("all guides have valid alternatives and camera links", () => {
  const byId = new Map(records.map((r) => [r.id, r]));
  assert.equal(byId.size, 929);
  for (const r of records) {
    assert.ok(r.areas.length && neighbors[r.id]?.length, r.name);
    if (r.pattern) assert.ok(moves[r.pattern], r.name);
    for (const id of neighbors[r.id]) {
      const alt = byId.get(id);
      assert.notEqual(id, r.id);
      assert.ok(alt.primaryMuscles.some((m) => r.primaryMuscles.includes(m)));
      assert.equal(r.category === "stretching", alt.category === "stretching");
    }
  }
  for (const tag of Object.values(focus).flatMap(Object.keys))
    assert.ok(
      records.some((r) => r.details.includes(tag)),
      tag,
    );
  assert.ok(
    !records
      .find((r) => r.name === "Upright Barbell Row")
      .details.includes("Rhomboids"),
  );
});
test("personal samples require visible joints and stable examples", () => {
  const pose = Array.from({ length: 33 }, (_, i) => ({
    x: 10,
    y: i * 5,
    inside: true,
    visibility: 1,
  }));
  const sample = snapshot(pose);
  assert.equal(sample.length, 24);
  assert.deepEqual(
    snapshot(pose.map((p) => ({ ...p, y: 2 * p.y + 40 }))),
    sample,
  );
  pose[11].inside = false;
  assert.equal(snapshot(pose), null);
  assert.equal(
    fit([
      [0, 0],
      [1, 1],
    ]),
    null,
  );
});
test("personal practice requires a full cycle and excludes lost tracking from holds", () => {
  const a = [0, 0],
    b = [1, 1],
    start = fit([a, a]),
    end = fit([b, b]);
  const rep = matcher({ start, end });
  const counts = [a, a, b, b, null, a, a, b, b, a, a, a].map(
    (x, i) => rep(x, i * 200).reps,
  );
  assert.deepEqual(counts, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1]);
  const hold = matcher({ start });
  assert.deepEqual(
    [a, a, b, a, a, null, a, a].map((x, i) => hold(x, i * 200).ms),
    [0, 200, 200, 200, 400, 400, 400, 600],
  );
  assert.equal(hold(a, 3000).ms, 600);
});
