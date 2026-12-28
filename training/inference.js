// Browser and offline jobs must use identical features. Each sample spans one rep.
export const schema = "ascend-rep-v1";
export const movements = {
  squat: "short-range",
  push: "hips-out-of-line",
  jack: "low-arms",
};

function angle(a, b, c) {
  const direction = (p) => Math.atan2(p.y - b.y, p.x - b.x);
  return (Math.acos(Math.cos(direction(a) - direction(c))) * 180) / Math.PI;
}

// Pixel coordinates keep limb angles independent of the camera aspect ratio.
export function measure(exercise, points) {
  const visible = (p) => p?.inside && p.visibility >= 0.65;
  if (exercise === "jack") {
    const joints = [11, 12, 15, 16, 27, 28].map((i) => points[i]);
    if (!joints.every(visible)) return null;
    const [l, r, a, b, x, y] = joints;
    const width = Math.abs(l.x - r.x);
    if (width < 1) return null;
    return [
      Math.min(l.y - a.y, r.y - b.y) / width,
      Math.abs(x.x - y.x) / width,
    ];
  }
  // Use the most visible side, excluding any frame with obscured required joints.
  const indices =
    exercise === "squat" ? [11, 23, 25, 27] : [11, 13, 15, 23, 27];
  const [side] = [0, 1]
    .map((offset) => indices.map((i) => points[i + offset]))
    .filter((a) => a.every(visible))
    .sort(
      (a, b) =>
        Math.min(...b.map((p) => p.visibility)) -
        Math.min(...a.map((p) => p.visibility)),
    );
  if (!side) return null;
  if (exercise === "squat") {
    const [s, h, k, a] = side;
    return [angle(h, k, a), angle(s, h, k)];
  }
  const [s, e, w, h, a] = side;
  return [angle(s, e, w), angle(s, h, a)];
}
export function summarize(sequence) {
  const valid = sequence.filter(Boolean);
  if (valid.length < 8 || valid.length / sequence.length < 0.85) return null;
  return [0, 1].flatMap((index) => {
    const values = valid.map((frame) => frame[index]).sort((a, b) => a - b);
    const quantile = (q) => values[Math.floor((values.length - 1) * q)];
    return [quantile(0.1), quantile(0.5), quantile(0.9)];
  });
}
export function classify(model, exercise, sequence) {
  if (model.schema !== schema || model.exercise !== exercise)
    throw Error("Model mismatch");
  const features = summarize(sequence);
  if (!features) return null;
  const score = model.weights.reduce(
    (value, w, i) =>
      value + (w * (features[i] - model.mean[i])) / model.scale[i],
    model.bias,
  );
  return { label: score > 0 ? movements[exercise] : "ok", score };
}
