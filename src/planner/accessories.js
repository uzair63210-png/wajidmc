// Curated guide IDs keep prescription separate from the larger reference
// library. Each exercise declares its equipment and applicable exclusions.
const entries = [
  [
    "ascend-seated-band-row",
    "Seated band row",
    "Back",
    "Resistance band",
    "ws",
  ],
  ["Bent_Over_Two-Dumbbell_Row", "Bent-over row", "Back", "Dumbbells", "wsk"],
  ["ascend-prone-w-raise", "Prone W raise", "Back", null, "s"],
  ["ascend-prone-t-raise", "Prone T raise", "Back", null, "s"],
  ["Butt_Lift_Bridge", "Glute bridge", "Lower body", null, "ka"],
  [
    "ascend-side-lying-hip-adduction",
    "Side-lying hip adduction",
    "Lower body",
    null,
    "k",
  ],
  ["ascend-wall-sit", "Wall sit", "Lower body", null, "ka", true],
  ["Dumbbell_Floor_Press", "Floor press", "Upper body", "Dumbbells", "ws"],
  ["ascend-wall-push-up", "Wall push-up", "Upper body", null, "wsa"],
  ["ascend-standing-t-hold", "Standing T hold", "Upper body", null, "s", true],
  ["Plank", "Forearm plank", "Core", null, "wska", true],
  ["ascend-bird-dog", "Bird dog", "Core", null, "wsk"],
  ["Crunches", "Crunch", "Core", null, "k"],
];
export const accessories = entries.map(
  ([id, name, group, gear, limits, hold = false]) => ({
    id,
    name,
    group,
    gear,
    limits,
    hold,
    record: id,
  }),
);
export const focuses = [
  "Balanced",
  "Back",
  "Lower body",
  "Upper body",
  "Core",
  "Classic",
];
export const groupOf = (l) =>
  l.group ??
  {
    push: "Upper body",
    squat: "Lower body",
    chair: "Lower body",
    jack: "Conditioning",
    band: "Upper body",
    raise: "Upper body",
    curl: "Upper body",
    calf: "Lower body",
  }[l.id];
export const excluded = (code) =>
  accessories.filter((l) => l.limits.includes(code)).map((l) => l.id);
