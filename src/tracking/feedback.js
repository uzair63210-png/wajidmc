import { angle, phase } from "./movement.js";
const clamp = (x) => Math.max(0, Math.min(1, x));
// Compare only visible joints, from the same side as the rep classifier.
// A missing landmark is a tracking problem, never a form diagnosis.
export function inspect(points, index) {
  const pose = phase(points, index);
  const visible = (i) => points[i]?.inside && points[i].visibility > 0.6;
  const unknown = { pose: "missing", position: 0 };
  if (index === 2) {
    if (pose === "missing") return unknown;
    const [ls, rs, lw, rw, lh, rh, la, ra] = [
      11, 12, 15, 16, 23, 24, 27, 28,
    ].map((i) => points[i]);
    const width = Math.abs(ls.x - rs.x);
    if (width < 12) return unknown;
    const spread = Math.abs(la.x - ra.x) / width;
    const height =
      (lh.y + rh.y - lw.y - rw.y) / Math.max(1, lh.y + rh.y - ls.y - rs.y);
    const position = clamp((spread - 0.65) / 1.2);
    const issue =
      spread > 1.5 && (lw.y >= ls.y || rw.y >= rs.y)
        ? "Raise both arms as you jump out."
        : null;
    return {
      position: Math.max(position, clamp(height * 0.7)),
      pose,
      issue,
      joints: [13, 14, 15, 16],
    };
  }
  const side = [0, 1].find((s) =>
    (index ? [11, 13, 15, 23, 27] : [11, 23, 25, 27]).every((i) =>
      visible(i + s),
    ),
  );
  if (side === undefined) return unknown;
  const [shoulder, elbow, wrist, hip, knee, ankle] = [
    11, 13, 15, 23, 25, 27,
  ].map((i) => points[i + side]);
  const bend = index ? angle(shoulder, elbow, wrist) : angle(hip, knee, ankle);
  const position = clamp((165 - bend) / 70);
  if (
    index &&
    Math.abs(shoulder.x - ankle.x) > 1.4 * Math.abs(shoulder.y - ankle.y) &&
    wrist.y > shoulder.y &&
    angle(shoulder, hip, ankle) < 145
  )
    return {
      position,
      pose: "missing",
      issue: "Align your hips with your shoulders and ankles.",
      joints: [23 + side],
    };
  if (pose === "missing") return unknown;
  return { position, pose };
}

// Debounce transient errors. A partial attempt is recognizable on the return,
// not while the user may still be descending.
export function coach(index) {
  let since,
    lastIssue,
    peak = 0,
    started = false,
    until = 0,
    reminder,
    previous = 0;
  return (points, time) => {
    const result = inspect(points, index);
    if (time - previous > 700 || result.pose === "missing") {
      started = false;
      peak = 0;
      until = 0;
    }
    previous = time;
    if (result.issue !== lastIssue) {
      since = time;
      lastIssue = result.issue;
    }
    if (time - since < 350) result.issue = null;
    if (result.pose === "ready") {
      if (started && peak > 0.35 && peak < 0.78) {
        reminder = [
          "Try a fuller squat within your comfortable range.",
          "Bend your elbows a little more if comfortable.",
          "Move your feet apart and lift both hands.",
        ][index];
        until = time + 1600;
      }
      started = true;
      peak = 0;
    } else if (started)
      peak = Math.max(peak, result.pose === "active" ? 1 : result.position);
    if (time < until && !result.issue) {
      result.issue = reminder;
      result.joints = [
        [25, 26],
        [13, 14],
        [15, 16],
      ][index];
    }
    return result;
  };
}
