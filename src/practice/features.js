import { angle } from "../tracking/movement.js";
export const schema = "ascend-window-1";
export const moves = {
  squat: [
    "Squats",
    "Bodyweight",
    "Side view. Stand tall, squat to a comfortable depth, then rise.",
  ],
  push: [
    "Push-ups",
    "Bodyweight",
    "Side view. Start in a high plank and lower your chest before pressing up.",
  ],
  jack: [
    "Jumping jacks",
    "Bodyweight",
    "Face forward. Open your legs while lifting both arms, then return.",
  ],
  curl: [
    "Biceps curls",
    "Gym",
    "Side view. Keep elbows at your ribs and bring your hands toward your shoulders.",
  ],
  press: [
    "Shoulder press",
    "Gym",
    "Face forward. Start hands at shoulder height and press upward.",
  ],
  raise: [
    "Lateral raises",
    "Gym",
    "Face forward. Lift slightly bent arms to shoulder height and lower.",
  ],
  plank: [
    "Forearm plank",
    "Static holds",
    "Side view. Support yourself on your forearms with a straight trunk.",
  ],
  wall: [
    "Wall sit",
    "Static holds",
    "Side view. Rest your back against a stable wall with knees comfortably bent.",
  ],
  tee: [
    "T hold",
    "Static holds",
    "Face forward. Hold both arms out to your sides at shoulder height.",
  ],
};
export const isHold = (id) => moves[id]?.[1] === "Static holds";
export const front = (id) => ["tee", "jack", "press", "raise"].includes(id);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const visible = (p) => p && p.visibility >= 0.6 && p.inside;
// Pixels avoid aspect-ratio distortion. Average reliable sides for frontal movements.
export function features(points, both = false) {
  const vectors = [];
  for (const side of [0, 1]) {
    const joints = [11, 13, 15, 23, 25, 27].map((i) => points[i + side]);
    if (!joints.every(visible)) continue;
    const [s, e, w, h, k, a] = joints;
    const torso = distance(s, h);
    if (torso < 20) continue;
    vectors.push([
      angle(h, k, a) / 180,
      angle(s, e, w) / 180,
      angle(h, s, e) / 180,
      Math.abs(h.y - s.y) / torso,
      (s.y - w.y) / torso,
      angle(s, h, a) / 180,
    ]);
  }
  if (!vectors.length || (both && vectors.length !== 2)) return null;
  const v = vectors[0].map((x, i) =>
    vectors.length === 2 ? (x + vectors[1][i]) / 2 : x,
  );
  return v.every(Number.isFinite) ? v : null;
}
export function summarize(frames) {
  return frames[0].flatMap((_, i) => {
    const series = frames.map((v) => v[i]).sort((a, b) => a - b);
    const pick = (q) => series[Math.round((series.length - 1) * q)];
    return [pick(0.1), pick(0.5), pick(0.9), pick(0.9) - pick(0.1)];
  });
}
export function predict(model, frames) {
  if (model.schema !== schema) throw Error("Incompatible recognition data");
  const xs = summarize(frames);
  const ranked = model.classes
    .map(({ id, center, radius }) => {
      const d = Math.sqrt(
        xs.reduce(
          (sum, x, i) => sum + ((x - center[i]) / model.scale[i]) ** 2,
          0,
        ),
      );
      return { id, d, radius };
    })
    .sort((a, b) => a.d - b.d);
  const [best, next] = ranked;
  return best.d > best.radius || best.d > next.d * 0.95 ? "unknown" : best.id;
}
