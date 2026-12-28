import { observePose, front, moves } from "../../src/practice/features.js";
export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
// Two-dimensional camera projections, varying proportions, timing, and camera roll.
export function sample(id, person, seed, phase = null, stress = false) {
  const body = random(1037 + person * 7087),
    rng = random(seed);
  const limb = () => 47 + body() * 8;
  const thigh = limb(),
    shin = limb(),
    arm = limb() * 0.75,
    forearm = limb() * 0.75,
    torso = limb() * 1.34;
  const shoulder = 18 + body() * 10,
    amplitude = 0.84 + rng() * 0.25;
  const sign = body() < 0.5 ? -1 : 1,
    roll = (rng() - 0.5) * 0.16;
  const period = 1.5 + rng() * 1.6,
    offset = phase ?? rng();
  const nuisance = random(seed + 0x45a21);
  const jitter = stress ? 6.5 : 2.5 + nuisance() * 2;
  const cameraX = stress ? 0.77 + 0.16 * nuisance() : 0.91 + 0.15 * nuisance();
  const cameraY = 0.97 + 0.06 * nuisance();
  const occludeFarSide =
    !front(id) && !["split", "donkey"].includes(id) && nuisance() < 0.28;
  const paceJitter = stress ? 0.23 : 0.07;
  const forward = front(id) || id === "idle";
  const add = ([x, y], length, degrees) => [
    x + length * Math.sin((degrees * Math.PI) / 180),
    y + length * Math.cos((degrees * Math.PI) / 180),
  ];
  return Array.from({ length: 21 }, (_, j) => {
    const t =
      (1 -
        Math.cos(
          2 *
            Math.PI *
            (offset +
              (j * 0.1 + paceJitter * Math.sin(j * 0.33) * 0.26) / period),
        )) *
      0.5 *
      amplitude;
    const points = [];
    for (let side = 0; side < 2; side++) {
      const dir = side ? 1 : -1;
      let h = [forward ? dir * 15 : 0, 0],
        s = add(h, torso, 180),
        k = add(h, thigh, 3),
        a = add(k, shin, 0);
      if (forward) s[0] = dir * shoulder;
      let upper = forward ? dir * 10 : 5,
        lower = upper + 5;
      if (id === "squat" || id === "wall") {
        const bend = id === "wall" ? 1 : t;
        k = add(h, thigh, (id === "wall" ? 90 : 75) * bend);
        a = add(k, shin, id === "wall" ? 0 : -18 * t);
        s = add(h, torso, 180 - (id === "wall" ? 0 : 32 * t));
        upper = lower = id === "wall" ? 55 : 10 + 75 * t;
      } else if (id === "push" || id === "plank") {
        const plank = id === "plank";
        const tilt = plank ? 10 : 22 - 14 * t;
        s = add(h, torso, 90 + tilt);
        k = add(h, thigh, -90 + tilt);
        a = add(k, shin, -90 + tilt);
        upper = plank ? 0 : -45 * t;
        lower = plank ? 90 : 45 * t;
      } else if (id === "row" || id === "hinge") {
        const bend = id === "row" ? 1 : t;
        s = add(h, torso, 180 - 59 * bend);
        k = add(h, thigh, 17 * bend);
        a = add(k, shin, -4 * bend);
        upper = id === "row" ? 4 - 77 * t : 0;
        lower = id === "row" ? 8 + 12 * t : 4;
      } else if (id === "seated") {
        k = add(h, thigh, 99);
        a = add(k, shin, 64);
        upper = 86 - 103 * t;
        lower = 89;
      } else if (id === "lat") {
        k = add(h, thigh, dir * 20);
        k[1] = 8;
        a = add(k, shin, 0);
        upper = dir * (156 - 116 * t);
        lower = dir * (170 + 28 * t);
      } else if (id === "upright") {
        upper = dir * (8 + 77 * t);
        lower = dir * (5 - 57 * t);
      } else if (id === "straight") {
        s = add(h, torso, 164);
        upper = 128 - 143 * t;
        lower = upper + 6;
      } else if (id === "extension") {
        k = add(h, thigh, 90);
        a = add(k, shin, 82 * t);
        upper = 10;
        lower = 84;
      } else if (id === "overhead") {
        upper = 176;
        lower = 178 + 126 * t;
      } else if (id === "kickback") {
        s = add(h, torso, 116);
        k = add(h, thigh, 18);
        a = add(k, shin, -4);
        upper = -73;
        lower = 14 - 84 * t;
      } else if (id === "split") {
        // Front knee travels forward while the trailing shin inclines behind.
        k = add(h, thigh, side ? 24 + 54 * t : -20 + 22 * t);
        a = add(k, shin, side ? 16 - 24 * t : -32 - 54 * t);
        upper = 6;
        lower = 12;
      } else if (["crunch", "bridge", "floorpress"].includes(id)) {
        // A planted foot sits a fixed distance from the shoulders. Solve the
        // knee as the upper intersection of thigh and shin circles.
        const lift = id === "bridge" ? 31 * t : id === "crunch" ? -29 * t : 0;
        s = add(h, torso, -90 + lift);
        a =
          id === "bridge"
            ? [s[0] + torso + thigh * 1.25, s[1]]
            : [thigh * 1.25, 0];
        const d = Math.hypot(...a);
        const along = (thigh ** 2 - shin ** 2 + d ** 2) / (2 * d);
        const height = Math.sqrt(Math.max(0, thigh ** 2 - along ** 2));
        k = [
          (along * a[0] + height * a[1]) / d,
          (along * a[1] - height * a[0]) / d,
        ];
        upper = lower = id === "crunch" ? 110 : 91;
        if (id === "floorpress") {
          upper = 94 + 86 * t;
          lower = 184;
        }
      } else if (id === "legraise" || id === "boat" || id === "reverse") {
        const tilt = id === "boat" ? 48 : id === "reverse" ? 24 : 0;
        const leg = id === "boat" ? 47 : id === "reverse" ? -tilt : 6 + 76 * t;
        s = add(h, torso, -90 - tilt);
        k = add(h, thigh, 90 + leg);
        a = add(k, shin, 86 + leg);
        upper = lower = id === "reverse" ? 0 : 90;
      } else if (id === "calf") {
        // Use the projected heel-to-toe angle below. Ankles and legs
        // translate together during the rise because the toes stay planted.
        upper = 8;
        lower = 12;
      } else if (id === "hamcurl" || id === "superman") {
        const lifted = id === "superman";
        s = add(h, torso, lifted ? 104 : 90);
        k = add(h, thigh, lifted ? -103 : -90);
        a = add(k, shin, lifted ? -107 : -90 - 106 * t);
        upper = lower = lifted ? 102 : 90;
      } else if (id === "donkey") {
        s = add(h, torso, 94);
        upper = lower = 1;
        const rotation = side ? 85 * t : 0;
        k = add(h, thigh, -rotation);
        a = add(k, shin, -89 - rotation);
      } else if (id === "abduction") {
        const abduction = side ? 4 + 39 * t : 4;
        k = add(h, thigh, dir * abduction);
        a = add(k, shin, dir * abduction);
      } else if (id === "sidebend") {
        const bend = (dir * (sign * 31 * t) * Math.PI) / 180;
        s = [
          torso * Math.sin(bend * dir) + dir * shoulder * Math.cos(bend),
          -torso * Math.cos(bend) + shoulder * Math.sin(bend),
        ];
        k = add(h, thigh, dir * 5);
        a = add(k, shin, dir * 5);
        upper = lower = dir * 8;
      } else if (id === "curl") lower = 10 + 132 * t;
      else if (id === "jack") {
        upper = lower = dir * (7 + 151 * t);
        k = add(h, thigh, dir * (30 * t - 6));
        a = add(k, shin, dir * (30 * t - 6));
      } else if (id === "press") {
        upper = dir * (65 + 102 * t);
        lower = dir * 179;
      } else if (id === "raise" || id === "tee") {
        upper = dir * (id === "tee" ? 90 : 9 + 82 * t);
        lower = upper + dir * 5;
      }
      const e = add(s, arm, upper),
        w = add(e, forearm, lower);
      const footAngle = id === "calf" ? 35 * t : 0;
      const heel = add(a, shin * 0.15, -32 - footAngle);
      const toe = add(heel, shin * 0.44, 90 - footAngle);
      // Translating the entire rig leaves normalized pose features unchanged.
      const rise = id === "calf" ? toe[1] - thigh - shin - shin * 0.127 : 0;
      [s, e, w, h, k, a, heel, toe].forEach(([x, y], i) => {
        const noise = () => jitter * (rng() - 0.5);
        const tx = x * cameraX,
          ty = (y - rise) * cameraY;
        points[11 + side + [0, 2, 4, 12, 14, 16, 18, 20][i]] = {
          x: 240 + sign * (tx * Math.cos(roll) - ty * Math.sin(roll)) + noise(),
          y: 240 + ty * Math.cos(roll) + tx * Math.sin(roll) + noise(),
          inside: true,
          visibility: side && occludeFarSide ? 0.38 : 1,
        };
      });
    }
    return observePose(id, points);
  });
}
export const classes = [...Object.keys(moves), "idle"];
