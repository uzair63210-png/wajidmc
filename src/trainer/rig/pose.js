import { Vector3 } from "three";

const v = (x, y, z) => new Vector3(x, y, z);
const { sin, cos, sqrt, asin, PI } = Math;
export const UP = v(0, 1, 0);

// In metres. Y points up, +Z is the direction the standing athlete faces.
export function posture(id, t) {
  const squat = id === "squat" || id === "chair";
  const airborne = id === "jack" ? 0.12 * sin(PI * t) : 0;
  const stance = id === "jack" ? 0.078 + 0.39 * t : squat ? 0.195 : 0.14;
  const footAngle = id === "calf" ? 0.77 * t : id === "push" ? 1.14 : 0;
  const ankle = v(
    0,
    0.089 * cos(footAngle) + 0.18 * sin(footAngle) + airborne,
    0.18 * (1 - cos(footAngle)) - 0.089 * sin(footAngle),
  );
  const shin = squat ? 0.43 * t : 0;
  const thigh = squat ? 1.47 * t : 0;
  const knee = ankle.clone().add(v(0, 0.42 * cos(shin), 0.42 * sin(shin)));
  const hip = knee.clone().add(v(0, 0.435 * cos(thigh), -0.435 * sin(thigh)));
  // The feet spread in a jack, so the pelvis follows a shorter vertical arc.
  const height = sqrt(0.855 ** 2 - (stance - 0.102) ** 2);
  if (!squat) {
    hip.y = ankle.y + height;
    knee.y = ankle.y + (height * 0.42) / 0.855;
  }
  let pitch = squat ? 0.57 * t : 0;
  if (id === "push") {
    const lift = asin((0.65 - 0.415 * t - ankle.y) / 1.395);
    pitch = PI / 2 - lift;
    ankle.z = -0.91;
    knee.copy(ankle).add(v(0, 0.42 * sin(lift), 0.42 * cos(lift)));
    hip.copy(ankle).add(v(0, 0.855 * sin(lift), 0.855 * cos(lift)));
  }
  return { stance, footAngle, ankle, knee, hip, pitch };
}

export function arms(id, t, side, shoulder) {
  if (id === "push") {
    // Solve two rigid links with planted hands. Project the elbow bend onto
    // the plane perpendicular to the shoulder-wrist line, flaring it outward.
    const wrist = v(side * 0.265, 0.066, 0.455);
    const axis = wrist.clone().sub(shoulder);
    const d = axis.length();
    axis.normalize();
    const bend = v(side * 0.68, 0, -1);
    bend.addScaledVector(axis, -bend.dot(axis)).normalize();
    const elbow = shoulder
      .clone()
      .addScaledVector(axis, d / 2)
      .addScaledVector(bend, sqrt(Math.max(0, 0.305 ** 2 - d ** 2 / 4)));
    return { elbow, wrist };
  }
  const squat = id === "squat" || id === "chair";
  const raise = id === "raise" || id === "jack" || id === "anatomy";
  const curl = id === "curl" || id === "band";
  const swing =
    id === "anatomy"
      ? 0.36
      : raise
        ? 0.14 + t * (id === "jack" ? 2.59 : 1.43)
        : 0;
  const flex = curl ? 0.14 + 2.17 * t : squat ? 1.59 : 0.18;
  const upper = squat ? 1.35 : 0;
  const elbow = shoulder
    .clone()
    .add(
      raise
        ? v(side * 0.297 * sin(swing), -0.297 * cos(swing), 0.058)
        : v(
            side * (squat ? -0.032 : 0.044),
            -0.301 * cos(upper),
            0.301 * sin(upper),
          ),
    );
  const wrist = elbow
    .clone()
    .add(
      raise
        ? v(side * 0.297 * sin(swing), -0.297 * cos(swing), 0.071)
        : v(
            side * (squat ? -0.047 : 0.02),
            -0.301 * cos(flex),
            0.301 * sin(flex),
          ),
    );
  return { elbow, wrist };
}
