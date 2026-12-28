import test from "node:test";
import assert from "node:assert/strict";
import catalog from "../public/catalog.json" with { type: "json" };
import { extra } from "../src/trainer/supplement.js";
import { annotate, cues } from "../src/trainer/anatomy.js";
import { moves } from "../src/practice/features.js";
const guides = [...catalog, ...extra].map(annotate);
const byName = (name) => guides.find((r) => r.name === name);

test("equipment and compound exercise names do not create unrelated muscle tags", () => {
  for (const [name, tag] of [
    ["Boat hold", "Lateral deltoid"],
    ["Calf Press On The Leg Press Machine", "Vasti & rectus femoris"],
    ["Lying Close-Grip Barbell Triceps Press To Chin", "Latissimus dorsi"],
    ["Kneeling High Pulley Row", "Upper trapezius"],
    ["Handstand Push-Ups", "Sternal pectorals"],
    ["Seated Calf Raise", "Gastrocnemius"],
  ])
    assert.ok(!byName(name).details.includes(tag), name);
  assert.ok(byName("Standing T hold").details.includes("Lateral deltoid"));
  assert.ok(byName("Seated Calf Raise").details.includes("Soleus"));
});
test("additional guides have unique names, coaching steps and equipment", () => {
  assert.equal(
    new Set(guides.map((g) => g.name.toLowerCase())).size,
    guides.length,
  );
  for (const r of extra) {
    assert.ok(r.equipment && cues[r.primaryMuscles[0]], r.name);
    assert.ok(
      r.instructions.length >= 3 &&
        r.instructions.every((x) => x.trim().length > 0),
      r.name,
    );
  }
});
test("camera links distinguish joint movements and camera positions", () => {
  for (const [name, id] of [
    ["Supported standing calf raise", "calf"],
    ["Prone hamstring curl", "hamcurl"],
    ["Side Leg Raises", "abduction"],
    ["Standing side bend", "sidebend"],
    ["Donkey kick", "donkey"],
    ["Superman hold", "superman"],
  ]) {
    assert.equal(byName(name).pattern, id);
    assert.ok(moves[id]);
  }
  for (const name of [
    "Seated soleus raise",
    "Seated Leg Curl",
    "Side-lying hip abduction",
    "Kneeling push-up",
  ])
    assert.equal(byName(name).pattern, undefined);
});
