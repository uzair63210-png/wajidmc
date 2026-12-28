import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { classify, movements, schema, summarize } from "./inference.js";

// A small class-balanced ridge logistic model for each movement.
function fit(exercise, rows) {
  const X = rows.map((r) => summarize(r.frames));
  const y = rows.map((r) => Number(r.label !== "ok"));
  const counts = [0, 1].map((v) => y.filter((t) => t === v).length);
  const sum = (fn) => X.reduce((a, row, i) => a + fn(row, i), 0);
  const mean = X[0].map((_, i) => sum((row) => row[i]) / X.length);
  const scale = mean.map(
    (m, i) => Math.sqrt(sum((row) => (row[i] - m) ** 2) / X.length) || 1,
  );
  const Z = X.map((row) => row.map((x, i) => (x - mean[i]) / scale[i]));
  const weights = mean.map(() => 0);
  let bias = 0;
  for (let step = 0; step < 500; step++) {
    const residual = Z.map((row, j) => {
      const logit = row.reduce((s, x, i) => s + x * weights[i], bias);
      return (1 / (1 + Math.exp(-logit)) - y[j]) / (2 * counts[y[j]]);
    });
    bias -= 0.1 * sum((_, j) => residual[j]);
    weights.forEach((w, i) => {
      weights[i] -= 0.1 * (sum((_, j) => residual[j] * Z[j][i]) + 0.01 * w);
    });
  }
  return { schema, exercise, mean, scale, weights, bias };
}
const [, , input, output] = process.argv;
const raw = readFileSync(input);
const data = JSON.parse(raw);
if (data.schema !== schema || !["synthetic", "video"].includes(data.source))
  throw Error("Invalid source or schema");
const subjects = new Map(),
  clips = new Set();
for (const r of data.samples) {
  if (
    !Object.hasOwn(movements, r.exercise) ||
    !["ok", movements[r.exercise]].includes(r.label)
  )
    throw Error("Unsupported exercise or label");
  if (
    !["train", "test"].includes(r.split) ||
    !r.subject ||
    !r.hash ||
    clips.has(r.hash)
  )
    throw Error("Invalid split, missing subject or duplicate clip");
  if (subjects.has(r.subject) && subjects.get(r.subject) !== r.split)
    throw Error("Subject leakage across train and test");
  subjects.set(r.subject, r.split);
  clips.add(r.hash);
  if (
    !r.frames.every(
      (frame) =>
        frame === null || (frame.length === 2 && frame.every(Number.isFinite)),
    ) ||
    !summarize(r.frames)
  )
    throw Error("Missing or unreliable pose sequence");
}
if (!clips.size) throw Error("No samples");
const models = [];
for (const exercise of new Set(data.samples.map((s) => s.exercise))) {
  const split = (name) =>
    data.samples.filter((r) => r.exercise === exercise && r.split === name);
  const train = split("train"),
    test = split("test");
  for (const subset of [train, test]) {
    for (const label of ["ok", movements[exercise]])
      if (!subset.some((r) => r.label === label))
        throw Error("Both splits must contain both labels");
  }
  const model = fit(exercise, train);
  const confusion = { tp: 0, fp: 0, tn: 0, fn: 0 };
  for (const row of test) {
    const result = classify(model, exercise, row.frames);
    confusion[
      (result.label === row.label ? "t" : "f") +
        (result.label === "ok" ? "n" : "p")
    ]++;
  }
  const { tp, fp, fn } = confusion;
  const metrics = {
    exercise,
    train: train.length,
    test: test.length,
    testSubjects: new Set(test.map((r) => r.subject)).size,
    confusion,
    precision: tp + fp ? tp / (tp + fp) : null,
    recall: tp / (tp + fn),
  };
  console.log(data.source, metrics);
  models.push({ ...model, metrics });
}
writeFileSync(
  output,
  JSON.stringify(
    {
      schema,
      source: data.source,
      approvedForLiveUse: false,
      datasetSHA256: createHash("sha256").update(raw).digest("hex"),
      provenance: data.provenance,
      models,
    },
    null,
    2,
  ),
);
