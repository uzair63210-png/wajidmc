import { features, front, moves } from "../../src/practice/features.js";
export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
// Two-dimensional camera projections, varying proportions, timing, and camera roll.
export function sample(id, person, seed, phase = null) {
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
  const forward = front(id) || id === "idle";
  const add = ([x, y], length, degrees) => [
    x + length * Math.sin((degrees * Math.PI) / 180),
    y + length * Math.cos((degrees * Math.PI) / 180),
  ];
  return Array.from({ length: 21 }, (_, j) => {
    const t =
      (1 - Math.cos(2 * Math.PI * (offset + (j * 0.1) / period))) *
      0.5 *
      amplitude;
    const points = [];
    for (let side = 0; side < 2; side++) {
      const dir = side ? 1 : -1;
      let h = [forward ? dir * 15 : 0, 0],
        s = add(h, torso, 180),
        k = add(h, thigh, 3),
        a = add(k, shin, 0);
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
      [s, e, w, h, k, a].forEach(([x, y], i) => {
        const noise = () => 4 * (rng() - 0.5);
        points[11 + side + [0, 2, 4, 12, 14, 16][i]] = {
          x: 240 + sign * (x * Math.cos(roll) - y * Math.sin(roll)) + noise(),
          y: 240 + y * Math.cos(roll) + x * Math.sin(roll) + noise(),
          inside: true,
          visibility: 1,
        };
      });
    }
    return features(points, front(id));
  });
}
export const classes = [...Object.keys(moves), "idle"];
