import { Vector3 } from "three";
const { sin, cos, sqrt, PI } = Math;
const v = (...coords) => new Vector3(...coords);
export const floor = [
  "hamcurl",
  "donkey",
  "superman",
  "bridge",
  "crunch",
  "legraise",
  "floorpress",
  "boat",
  "reverse",
  "plank",
  "push",
];
export const seat = ["seated", "lat", "extension"];
export const cameraAngles = {
  hamcurl: 1.34,
  donkey: 1.22,
  superman: 1.26,
  row: 1.15,
  seated: 1.22,
  lat: 0.26,
  hinge: 1.21,
  straight: 1.24,
  bridge: 1.29,
  split: 1.23,
  extension: 1.13,
  legraise: 1.28,
  crunch: 1.21,
  floorpress: 1.05,
  overhead: 1.24,
  kickback: 1.14,
  boat: 1.23,
  reverse: 1.31,
  plank: 1.33,
  wall: 1.13,
  press: 0.11,
  tee: 0.02,
  upright: 0.2,
};
export const highlights = {
  hamcurl: ["hamstrings"],
  donkey: ["glutes"],
  superman: ["lower back", "glutes"],
  abduction: ["abductors"],
  sidebend: ["Obliques"],
  row: ["middle back", "lats"],
  seated: ["middle back", "lats"],
  lat: ["lats", "biceps"],
  hinge: ["glutes", "hamstrings"],
  upright: ["shoulders", "traps"],
  straight: ["lats"],
  bridge: ["glutes", "hamstrings"],
  split: ["quadriceps", "glutes"],
  extension: ["quadriceps"],
  legraise: ["abdominals", "Hip flexors"],
  crunch: ["abdominals"],
  floorpress: ["chest", "triceps"],
  overhead: ["triceps"],
  kickback: ["triceps"],
  boat: ["abdominals"],
  reverse: ["glutes", "hamstrings"],
  plank: ["abdominals"],
  wall: ["quadriceps"],
  tee: ["shoulders"],
  press: ["shoulders", "triceps"],
};
// Two-link solution in the sagittal plane, positive offset placing the
// knee above a supine body or forward of a standing body.
function kneeAt(hip, ankle) {
  const axis = ankle.clone().sub(hip),
    d = axis.length();
  axis.normalize();
  const reach = (d * d + 0.435 ** 2 - 0.42 ** 2) / (2 * d);
  return hip
    .clone()
    .addScaledVector(axis, reach)
    .addScaledVector(
      v(0, axis.z, -axis.y),
      sqrt(Math.max(0, 0.435 ** 2 - reach ** 2)),
    );
}
function sagittal(origin, angle, length) {
  return origin.clone().add(v(0, length * cos(angle), length * sin(angle)));
}
export function practiceBody(id, t) {
  const stance = 0.115;
  let hip,
    knee,
    ankle,
    pitch = 0,
    footAngle = 0;
  if (id === "hamcurl" || id === "superman") {
    const lift = id === "superman" ? 0.12 : 0;
    hip = v(0, 0.145, -0.12);
    pitch = PI / 2 - lift;
    knee = sagittal(hip, -PI / 2 + lift, 0.435);
    const bend = id === "hamcurl" ? 1.83 * t : lift;
    ankle = sagittal(knee, -PI / 2 + bend, 0.42);
    footAngle = PI / 2 + bend;
  } else if (id === "donkey") {
    hip = v(0, 0.52, -0.06);
    return {
      hip,
      stance,
      pitch: 1.34,
      legFor(s) {
        // Keep the supporting knee fixed and the working knee bent.
        const angle = s === 1 ? 1.52 * t : 0;
        const knee = sagittal(hip, PI + angle, 0.435);
        const ankle = sagittal(knee, -PI / 2 + angle, 0.42);
        return { knee, ankle, footAngle: 1.76 + angle };
      },
    };
  } else if (id === "abduction" || id === "sidebend") {
    hip = v(0, 0.944, 0);
    return {
      hip,
      stance,
      pitch: 0,
      roll: id === "sidebend" ? -0.29 * t : 0,
      legFor(s) {
        const arc = id === "abduction" && s === 1 ? 0.62 * t : 0;
        return {
          ankle: v(0.855 * sin(arc), hip.y - 0.855 * cos(arc), 0),
          knee: v(0.435 * sin(arc), hip.y - 0.435 * cos(arc), 0),
          footAngle: 0,
          arc,
        };
      },
    };
  } else if (["row", "kickback", "hinge", "straight"].includes(id)) {
    const f = id === "hinge" ? t : id === "straight" ? 0.34 : 1;
    ankle = v(0, 0.089, 0);
    knee = sagittal(ankle, 0.15 * f, 0.42);
    hip = sagittal(knee, -0.57 * f, 0.435);
    pitch = (id === "hinge" ? 1.08 : 1.12) * f;
  } else if (seat.includes(id) || id === "wall") {
    hip = v(0, 0.519, -0.322);
    knee = v(0, 0.509, 0.113);
    const angle = id === "extension" ? 1.48 * t : id === "seated" ? 1.27 : 0;
    ankle = sagittal(knee, PI - angle, 0.42);
    footAngle = -angle;
    if (id === "seated") {
      pitch = -0.075;
    }
  } else if (id === "split") {
    hip = v(0, 0.824 - 0.311 * t, 0.025);
    // The rear heel rises and the ball of the foot stays planted.
    return {
      hip,
      pitch: 0.11,
      stance,
      legFor: (s) => {
        const a = s === 1 ? 0 : 1.19;
        const ankle = v(
          0,
          0.089 * cos(a) + 0.18 * sin(a),
          (s === 1 ? 0.361 : -0.397) + 0.18 * (1 - cos(a)) - 0.089 * sin(a),
        );
        return { ankle, knee: kneeAt(hip, ankle), footAngle: a };
      },
    };
  } else if (["bridge", "crunch", "floorpress"].includes(id)) {
    pitch =
      -PI / 2 + (id === "crunch" ? 0.51 * t : id === "bridge" ? -0.5 * t : 0);
    hip = v(
      0,
      0.143 + (id === "bridge" ? 0.54 * sin(0.5 * t) : 0),
      id === "bridge" ? 0.54 * (cos(0.5 * t) - 1) : 0,
    );
    ankle = v(0, 0.089, 0.438);
    knee = kneeAt(hip, ankle);
  } else if (id === "boat" || id === "legraise") {
    pitch = id === "boat" ? -0.86 : -PI / 2;
    hip = v(0, 0.141, 0);
    const angle = id === "boat" ? 0.84 : 1.5 - 1.36 * t;
    knee = sagittal(hip, angle, 0.435);
    ankle = sagittal(knee, angle + 0.07, 0.42);
    footAngle = -PI + angle + 0.07;
  } else if (id === "reverse") {
    const rise = 0.42;
    pitch = -PI / 2 + rise;
    ankle = v(0, 0.091, 0.79);
    knee = sagittal(ankle, -PI / 2 + rise, 0.42);
    hip = sagittal(knee, -PI / 2 + rise, 0.435);
    footAngle = -PI / 2 - rise;
  } else if (id === "plank") {
    pitch = PI / 2 - 0.113;
    footAngle = 1.14;
    ankle = v(0, 0.2, -0.847);
    knee = sagittal(ankle, pitch, 0.42);
    hip = sagittal(knee, pitch, 0.435);
  } else return;
  return { hip, knee, ankle, pitch, footAngle, stance };
}
// Arm angles are expressed in world space to avoid compensating for
// torso pitch when reaching for bars, the floor or a fixed support.
export function practiceArms(id, t, s, p) {
  function angles(upper, lower) {
    const elbow = sagittal(p, PI - upper, 0.304);
    return { elbow, wrist: sagittal(elbow, PI - lower, 0.304) };
  }
  function outward(angle, tilt = 0) {
    return v(
      0.303 * s * sin(angle) * cos(tilt),
      -0.303 * cos(angle),
      0.303 * sin(angle) * sin(tilt),
    );
  }
  function arc(u, l, offset = 0) {
    const elbow = p.clone().add(outward(u, offset));
    return { elbow, wrist: elbow.clone().add(outward(l, offset)) };
  }
  switch (id) {
    case "hamcurl":
      return angles(1.48, 1.45);
    case "superman":
      return angles(1.68, 1.68);
    case "donkey":
      return angles(0.06, -0.06);
    case "abduction":
      return arc(0.85, 0.82);
    case "sidebend":
      return arc(0.07 - s * 0.29 * t, 0.02 - s * 0.29 * t);

    case "hinge":
      return angles(0.225 - 0.39 * t, 0.21 - 0.3 * t);
    case "row":
      return angles(-0.08 - 1.27 * t, -0.03 + 0.16 * t);
    case "kickback":
      return angles(-1.18, 0.32 - 1.44 * t);
    case "straight":
      return angles(2.55 - 2.49 * t, 2.29 - 2.3 * t);
    case "press":
      return arc(1.31 + 1.49 * t, 3.05 + 0.38 * t, 0.23);
    case "tee":
      return arc(PI / 2, PI / 2, 0.06);
    case "upright":
      return arc(0.12 + 1.26 * t, -0.1 - 1.06 * t, -0.38);
    case "seated":
      return angles(1.47 - 2.16 * t, 1.58 + 0.17 * t);
    case "extension":
    case "wall":
      return angles(1.35, 1.52);
    case "lat": {
      // Keep bar width constant. Elbows pass down beside the ribs while
      // wrists stay above elbows throughout the pull.
      const elbow = p.clone().add(outward(2.71 - 2.16 * t, 0.22));
      const wrist = p.clone().add(v(s * 0.224, 0, 0.157));
      const horizontal = (elbow.x - wrist.x) ** 2 + (elbow.z - wrist.z) ** 2;
      wrist.y = elbow.y + sqrt(0.304 ** 2 - horizontal);
      return { elbow, wrist };
    }
    case "split":
      return angles(1.08, 2.48);
    case "bridge":
    case "legraise":
      return angles(1.45, 1.44);
    case "crunch":
      return angles(1.95 - 0.28 * t, 1.91 - 0.27 * t);
    case "floorpress":
      return arc(1.3 + 1.64 * t, 3.09 + 0.16 * t, 0.42);
    case "overhead":
      return angles(3.32, 3.21 + 2.05 * t);
    case "boat":
      return angles(1.6, 1.61);
    case "reverse":
      return angles(0.06, -0.04);
    case "plank":
      return angles(0.03, 1.6);
  }
}
