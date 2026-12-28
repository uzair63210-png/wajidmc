import { angle } from "../tracking/movement.js";
export const schema = "ascend-window-4";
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
  row: [
    "Bent-over row",
    "Back",
    "Side view. Keep a steady hip hinge, pull both elbows back, then lower.",
  ],
  seated: [
    "Seated cable row",
    "Back",
    "Side view. Sit tall with knees slightly bent. Pull toward your ribs and reach forward again.",
  ],
  lat: [
    "Lat pulldown",
    "Back",
    "Front view. Sit facing the camera. Pull the bar toward your upper chest and return overhead.",
  ],
  hinge: [
    "Romanian deadlift",
    "Back",
    "Side view. With soft knees, push the hips back, keeping the load close, then stand tall.",
  ],
  upright: [
    "Upright row",
    "Back",
    "Front view. Lift the elbows out to a comfortable height below the shoulders. Lower smoothly.",
  ],
  straight: [
    "Straight-arm pulldown",
    "Back",
    "Side view. Keep a slight forward lean and soft elbows. Sweep the handle from overhead to your thighs.",
  ],
  bridge: [
    "Glute bridge",
    "Legs & glutes",
    "Side view. Lie on your back with knees bent and feet planted. Lift your hips until shoulders, hips and knees line up. Lower slowly.",
  ],
  split: [
    "Split squat",
    "Legs & glutes",
    "Side view, both legs visible. Start in a staggered stance. Lower both knees, then press back up. Switch sides between sets.",
  ],
  extension: [
    "Seated leg extension",
    "Legs & glutes",
    "Side view. Sit upright on a stable bench with knees bent. Straighten both knees together without locking them and lower slowly.",
  ],
  legraise: [
    "Lying leg raise",
    "Core",
    "Side view. Lie down, arms beside you. With knees softly extended and back supported, raise both legs toward vertical, then lower with control.",
  ],
  crunch: [
    "Abdominal crunch",
    "Core",
    "Side view. Lie on your back with knees bent and arms reaching toward your knees. Curl your shoulders off the floor and lower gently.",
  ],
  floorpress: [
    "Dumbbell floor press",
    "Chest & triceps",
    "Side view. Lie on your back with knees bent and elbows resting on the floor. Press light weights above your chest, then lower slowly.",
  ],
  overhead: [
    "Overhead triceps extension",
    "Chest & triceps",
    "Side view. Begin with arms reaching overhead. Keeping elbows near your ears, lower a light weight behind your head and extend again.",
  ],
  kickback: [
    "Triceps kickback",
    "Chest & triceps",
    "Side view. Hinge forward with elbows bent and upper arms beside your torso. Straighten both elbows behind you and slowly bend them again.",
  ],
  calf: [
    "Standing calf raise",
    "Legs & glutes",
    "Side view, shoes and floor visible. Stand with feet flat, rise onto the balls of both feet, pause and lower your heels. Use support for balance.",
  ],
  hamcurl: [
    "Prone hamstring curl",
    "Legs & glutes",
    "Side view. Lie face down with arms forward. Bend both knees to bring your heels toward your glutes while keeping your hips down, then lower slowly.",
  ],
  abduction: [
    "Standing side leg raise",
    "Legs & glutes",
    "Face forward. Keep one foot planted. Lift your other leg to the side without leaning, then return. Use support if needed and switch legs between sets.",
  ],
  sidebend: [
    "Standing side bend",
    "Core",
    "Face forward with feet planted and arms down. Slide one hand toward the outside of your knee, then return upright. Stay within comfortable range.",
  ],
  donkey: [
    "Donkey kick",
    "Legs & glutes",
    "Side view, both legs visible. Start on hands and knees. Keeping one knee bent, raise that thigh toward horizontal and return without arching your back.",
  ],
  superman: [
    "Superman hold",
    "Static holds",
    "Side view. Lie face down, arms overhead. Gently lift your arms and legs a little and hold while breathing. Avoid forcing the range.",
  ],
  boat: [
    "Boat hold",
    "Static holds",
    "Side view. Balance seated with torso reclined and legs lifted in a V. Reach arms forward and keep breathing.",
  ],
  reverse: [
    "Reverse plank hold",
    "Static holds",
    "Side view. Face upward with hands below your shoulders. Keep your hips lifted in line with your shoulders and heels.",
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
export const front = (id) =>
  [
    "tee",
    "jack",
    "press",
    "raise",
    "lat",
    "upright",
    "abduction",
    "sidebend",
  ].includes(id);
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
      // Signed vertical displacement separates raised legs from planted feet.
      (h.y - a.y) / torso,
    ]);
  }
  if (!vectors.length || (both && vectors.length !== 2)) return null;
  const v = vectors[0].map((x, i) =>
    vectors.length === 2 ? (x + vectors[1][i]) / 2 : x,
  );
  // A front-facing arm sweep can look like a jack. Include stance width
  // relative to torso length; a side view cannot measure foot separation.
  v.push(
    both
      ? distance(points[27], points[28]) / distance(points[11], points[23])
      : 0,
  );
  // Split squats require both knees, even though seen from the side.
  v.push(vectors.length === 2 ? Math.abs(vectors[0][0] - vectors[1][0]) : 0);
  // In side view, a planted toe with the heel rising distinguishes calf
  // raises from ordinary standing. Exclude feet seen end-on or occluded.
  const slopes = [];
  if (!both && v[3] > 0.78 && v[0] > 0.78) {
    for (const side of [0, 1]) {
      const heel = points[29 + side],
        toe = points[31 + side];
      if (!visible(heel) || !visible(toe)) continue;
      const foot = distance(heel, toe);
      if (foot >= 6) slopes.push((toe.y - heel.y) / foot);
    }
  }
  v.push(slopes.length ? slopes.reduce((a, b) => a + b, 0) / slopes.length : 0);
  // Frontal side bends and unilateral leg work are lost by averaging alone.
  v.push(
    both
      ? Math.abs(points[11].y - points[12].y) / distance(points[11], points[12])
      : 0,
  );
  v.push(vectors.length === 2 ? Math.abs(vectors[0][6] - vectors[1][6]) : 0);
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

// Check the landmarks required by each unilateral or foot-dependent move.
export function observePose(id, points) {
  if (
    ["split", "donkey"].includes(id) &&
    ![23, 24, 25, 26, 27, 28].every((i) => visible(points[i]))
  )
    return null;
  if (
    id === "calf" &&
    ![0, 1].some((side) => {
      const heel = points[29 + side],
        toe = points[31 + side];
      return visible(heel) && visible(toe) && distance(heel, toe) >= 6;
    })
  )
    return null;
  return features(points, front(id));
}
