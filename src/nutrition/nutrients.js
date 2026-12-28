// Column order corresponds to USDA nutrient IDs in scripts/foods.py.
export const nutrients = [
  ["Calories", "kcal"],
  ["Protein", "g"],
  ["Carbs", "g"],
  ["Fat", "g"],
  ["Fiber", "g"],
  ["Total sugars", "g"],
  ["Saturated fat", "g"],
  ["Sodium", "mg"],
  ["Potassium", "mg"],
  ["Calcium", "mg"],
  ["Iron", "mg"],
  ["Cholesterol", "mg"],
  ["Vitamin C", "mg"],
];

export function total(rows) {
  // Never turn incomplete data into a deceptively precise daily total.
  return nutrients.map((_, i) =>
    rows.some((row) => row[i] == null)
      ? null
      : rows.reduce((sum, row) => sum + row[i], 0),
  );
}

export function calculate(recipe, foods) {
  const { ingredients, servings, eaten } = recipe;
  if (!ingredients.length || !(servings > 0 && eaten > 0 && eaten <= servings))
    return null;
  const rows = [];
  for (const item of ingredients) {
    const food = foods.get(item.id);
    const grams = item.quantity * item.unit;
    if (!food || !Number.isFinite(grams) || grams <= 0) return null;
    rows.push(
      food.values.map((n) =>
        n == null ? null : (((n * grams) / 100) * eaten) / servings,
      ),
    );
  }
  return total(rows);
}

export function format(n, i) {
  return n == null
    ? "Unknown"
    : n.toLocaleString("en-US", { maximumFractionDigits: i === 0 ? 0 : 1 }) +
        " " +
        nutrients[i][1];
}

export function matchFoods(foods, query) {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  if (!tokens.length) return [];
  return foods
    .filter((food) => tokens.every((t) => food.search.includes(t)))
    .sort(
      (a, b) =>
        Number(b.search.startsWith(tokens[0])) -
          Number(a.search.startsWith(tokens[0])) ||
        a.name.length - b.name.length,
    )
    .slice(0, 18);
}
