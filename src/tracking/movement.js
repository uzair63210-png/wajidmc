// Use pixel coordinates: normalized x and y have different scales on wide cameras.
export function angle(a, b, c) {
  const direction = (p) => Math.atan2(p.y - b.y, p.x - b.x);
  return (Math.acos(Math.cos(direction(a) - direction(c))) * 180) / Math.PI;
}
export function phase(points, index) {
  const visible = (p) => p && p.visibility > 0.6 && p.inside;
  if (index === 2) {
    const [ls, rs, lw, rw, lh, rh, la, ra] = [
      11, 12, 15, 16, 23, 24, 27, 28,
    ].map((i) => points[i]);
    if (![ls, rs, lw, rw, lh, rh, la, ra].every(visible)) return "missing";
    const spread = Math.abs(la.x - ra.x) / Math.max(1, Math.abs(ls.x - rs.x));
    if (lw.y < ls.y && rw.y < rs.y && spread > 1.5) return "active";
    if (lw.y > lh.y && rw.y > rh.y && spread < 1.15) return "ready";
    return "moving";
  }
  for (const side of [0, 1]) {
    const [shoulder, elbow, wrist, hip, knee, ankle] = [
      11, 13, 15, 23, 25, 27,
    ].map((i) => points[i + side]);
    const push = index === 1;
    if (
      !(
        push
          ? [shoulder, elbow, wrist, hip, ankle]
          : [shoulder, hip, knee, ankle]
      ).every(visible)
    )
      continue;
    if (push) {
      if (
        Math.abs(shoulder.x - ankle.x) < 1.4 * Math.abs(shoulder.y - ankle.y) ||
        angle(shoulder, hip, ankle) < 145 ||
        wrist.y <= shoulder.y
      )
        return "missing";
    } else if (shoulder.y >= hip.y || knee.y >= ankle.y) return "missing";
    const bend = push ? angle(shoulder, elbow, wrist) : angle(hip, knee, ankle);
    return bend > 155 ? "ready" : bend < 110 ? "active" : "moving";
  }
  return "missing";
}
// Require both endpoints twice, with a complete return. Drop stale partial reps.
export function counter() {
  let stage = 0,
    last = "",
    since = 0,
    seen = -Infinity;
  return (pose, time) => {
    if (time - seen > 700) stage = 0;
    if (pose !== "missing") seen = time;
    if (last !== pose) {
      last = pose;
      since = time;
      return false;
    }
    if (time - since < 70) return false;
    if (stage === 0 && pose === "ready") stage = 1;
    else if (stage === 1 && pose === "active") stage = 2;
    else if (stage === 2 && pose === "ready") {
      stage = 1;
      return true;
    }
    return false;
  };
}
