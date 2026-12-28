import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
// Import text only. Upstream photos have separate usage rights.
const raw = readFileSync(process.argv[2]);
const rows = new Map();
for (const {
  id,
  name,
  category,
  level,
  equipment,
  primaryMuscles,
  secondaryMuscles,
  instructions,
} of JSON.parse(raw)) {
  if (!id || !name || !primaryMuscles.length) throw Error("Incomplete " + id);
  if (!instructions.length) continue;
  const key = name.trim().toLowerCase();
  rows.set(key, {
    id,
    name,
    category,
    level,
    equipment,
    primaryMuscles,
    secondaryMuscles,
    instructions,
  });
}
console.log(rows.size, createHash("sha256").update(raw).digest("hex"));
writeFileSync(
  "public/catalog.json",
  "[\n" +
    [...rows.values()].map((row) => JSON.stringify(row)).join(",\n") +
    "\n]\n",
);
