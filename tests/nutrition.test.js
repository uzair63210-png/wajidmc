import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { total, calculate, matchFoods } from "../src/nutrition/nutrients.js";
const foods = JSON.parse(
  readFileSync("public/nutrition/foods.json", "utf8"),
).map((f) => ({ ...f, search: f.name.toLowerCase() }));
const db = new Map(foods.map((f) => [f.id, f]));
test("USDA per-100g conversion accounts for units, batch size and portions eaten", () => {
  const banana = matchFoods(foods, "bananas raw")[0];
  const oil = matchFoods(foods, "olive oil")[0];
  assert.equal(banana.values[0], 89);
  assert.equal(oil.values[0], 884);
  const recipe = {
    ingredients: [
      { id: banana.id, quantity: 2, unit: 100 },
      { id: oil.id, quantity: 10, unit: 1 },
    ],
    servings: 4,
    eaten: 1.5,
  };
  const nutrients = calculate(recipe, db);
  assert.ok(Math.abs(nutrients[0] - 99.9) < 0.001);
  assert.ok(Math.abs(nutrients[1] - 0.8175) < 0.001);
  assert.equal(calculate({ ...recipe, eaten: 5 }, db), null);
  assert.equal(calculate({ ...recipe, servings: 0 }, db), null);
});
test("Unknown nutrient values stay unknown when meals are combined", () => {
  const result = total([
    [150, 5, 12, 2, null],
    [250, 8, 30, 2, 4],
  ]);
  assert.deepEqual(result.slice(0, 5), [400, 13, 42, 4, null]);
});
