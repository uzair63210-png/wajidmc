import { coach } from "../tracking/feedback.js";

// Keep landmarks local. Require consecutive frames at each endpoint before
// reporting a transition. A tracking gap cancels the unfinished cycle.
export function transitions(index, send) {
  const assess = coach(index);
  let last, reported, since, seen;
  return (points, time, live) => {
    const { pose, issue } = assess(points, time);
    if (!live) {
      last = reported = undefined;
    } else {
      if (seen != null && time - seen > 700 && reported !== "missing") {
        send("missing");
        reported = "missing";
        last = undefined;
      }
      if (pose !== "missing") seen = time;
      if (issue && pose !== "ready") {
        if (reported !== "missing") send("missing");
        reported = "missing";
        last = undefined;
      } else if (last !== pose) {
        last = pose;
        since = time;
      } else if (
        time - since >= 70 &&
        reported !== pose &&
        ["ready", "active"].includes(pose)
      ) {
        reported = pose;
        send(pose);
      }
    }
    return (
      issue ||
      {
        ready: "Ready · Begin your next rep",
        active: "Return to the starting position",
        missing: "Step back so your full body is visible",
        moving: "Move with control",
      }[pose]
    );
  };
}
