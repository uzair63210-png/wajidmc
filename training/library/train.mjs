// Fit an exercise similarity index to the whole guide corpus. The vocabulary
// and IDF weights come from this snapshot, so a re-import needs a fresh fit.
import { readFileSync, writeFileSync } from "node:fs";
import { annotate } from "../../src/trainer/anatomy.js";
import { extra } from "../../src/trainer/supplement.js";
const catalog = [
  ...JSON.parse(readFileSync("public/catalog.json")),
  ...extra,
].map(annotate);
const frequency = new Map();
const vectors = catalog.map((r) => {
  const weights = new Map();
  function add(word, n) {
    weights.set(word, (weights.get(word) || 0) + n);
  }
  for (const word of r.name.toLowerCase().match(/[a-z]+/g) || []) add(word, 3);
  for (const word of r.instructions
    .join(" ")
    .toLowerCase()
    .match(/[a-z]{4,}/g) || [])
    add(word, 0.25);
  for (const group of r.primaryMuscles) add("muscle:" + group, 7);
  for (const group of r.secondaryMuscles) add("muscle:" + group, 1);
  for (const detail of r.details) add("focus:" + detail, 4);
  for (const word of weights.keys())
    frequency.set(word, (frequency.get(word) || 0) + 1);
  return weights;
});
for (const v of vectors) {
  let length = 0;
  for (const [word, w] of v) {
    const x = w * Math.log(1 + catalog.length / frequency.get(word));
    v.set(word, x);
    length += x * x;
  }
  for (const [word, w] of v) v.set(word, w / Math.sqrt(length));
}
const neighbors = {};
for (const [i, r] of catalog.entries()) {
  const scores = [];
  for (const [j, a] of catalog.entries()) {
    if (i === j || !a.primaryMuscles.some((m) => r.primaryMuscles.includes(m)))
      continue;
    // Do not suggest a stretch or roller massage as a strength replacement.
    if ((r.category === "stretching") !== (a.category === "stretching"))
      continue;
    let score = 0;
    for (const [word, w] of vectors[i])
      score += w * (vectors[j].get(word) || 0);
    if (r.pattern && r.pattern === a.pattern) score += 0.5;
    if (r.category === a.category) score += 0.15;
    scores.push({ id: a.id, score });
  }
  neighbors[r.id] = scores.sort((a, b) => b.score - a.score).map((x) => x.id);
}
console.log(
  catalog.length,
  "guides;",
  Object.values(neighbors).filter((a) => a.length).length,
  "with alternatives",
);
writeFileSync("public/alternatives.json", JSON.stringify(neighbors));
