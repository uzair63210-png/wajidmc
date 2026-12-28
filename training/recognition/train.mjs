import { writeFileSync } from "node:fs";
import { schema, predict, summarize } from "../../src/practice/features.js";
import { classes, sample } from "./simulate.mjs";

const mean = (rows) =>
  rows[0].map((_, i) => rows.reduce((sum, r) => sum + r[i], 0) / rows.length);
function dataset(start, n, stress = false) {
  return classes.flatMap((id, index) =>
    Array.from({ length: n * 6 }, (_, j) => {
      const subject = start + Math.floor(j / 6);
      const frames = sample(
        id,
        subject,
        55771 * (index + 1) + 13709 * subject + 764147 * (j % 6),
        null,
        stress,
      );
      return { id, frames, x: summarize(frames) };
    }),
  );
}
const train = dataset(0, 80);
const center = mean(train.map((row) => row.x));
const scale = mean(
  train.map(({ x }) => x.map((v, i) => (v - center[i]) ** 2)),
).map((s) => Math.max(0.15, Math.sqrt(s)));
const model = {
  schema,
  source: "simulated pose sequences",
  scale,
  classes: classes.map((id) => {
    const rows = train.filter((r) => r.id === id).map((r) => r.x);
    const center = mean(rows);
    const distances = rows
      .map((row) =>
        Math.sqrt(
          row.reduce((s, v, i) => s + ((v - center[i]) / scale[i]) ** 2, 0),
        ),
      )
      .sort((a, b) => a - b);
    return {
      id,
      center,
      radius: Math.max(
        2,
        distances[Math.floor(distances.length * 0.99)] * 1.45,
      ),
    };
  }),
};
const test = dataset(80, 20),
  summary = {};
for (const row of test) {
  const prediction = predict(model, row.frames);
  const outcomes = (summary[row.id] ??= {});
  outcomes[prediction] = (outcomes[prediction] ?? 0) + 1;
}
const correct = classes.reduce((sum, id) => sum + (summary[id][id] ?? 0), 0);
// A second split uses stronger foreshortening, keypoint jitter and tempo changes
// outside the normal training distribution. Report rejects separately.
const stress = dataset(200, 20, true);
const stressSummary = {};
for (const row of stress) {
  const prediction = predict(model, row.frames);
  const outcomes = (stressSummary[row.id] ??= {});
  outcomes[prediction] = (outcomes[prediction] ?? 0) + 1;
}
const stressCorrect = classes.reduce(
  (sum, id) => sum + (stressSummary[id][id] ?? 0),
  0,
);
const rejected = classes.reduce(
  (sum, id) => sum + (stressSummary[id].unknown ?? 0),
  0,
);
const report = {
  schema,
  source: model.source,
  trainProfiles: 80,
  testProfiles: 20,
  train: train.length,
  test: test.length,
  correct,
  summary,
  stress: {
    test: stress.length,
    correct: stressCorrect,
    rejected,
    wrong: stress.length - stressCorrect - rejected,
    summary: stressSummary,
  },
};
console.log(report);
writeFileSync("src/practice/model.json", JSON.stringify(model, null, 2) + "\n");
writeFileSync(
  "training/recognition/report.json",
  JSON.stringify(report, null, 2) + "\n",
);
