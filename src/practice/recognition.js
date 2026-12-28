import model from "./model.json" with { type: "json" };
import { predict, isHold } from "./features.js";

// Require an excursion and return. A model match alone cannot add a rep.
function endpoints(id, [knee, elbow, arm, vertical, wrist, alignment], spread) {
  switch (id) {
    case "squat":
      return [knee > 0.86, knee < 0.63 && vertical > 0.55];
    case "push":
      return [elbow > 0.84, elbow < 0.64 && vertical < 0.6 && alignment > 0.8];
    case "jack":
      return [
        arm < 0.23 && spread < 1.2,
        arm > 0.66 && wrist > 0 && spread > 1.4,
      ];
    case "curl":
      return [elbow > 0.82, elbow < 0.48 && arm < 0.28];
    case "raise":
      return [arm < 0.24, arm > 0.42 && arm < 0.62 && elbow > 0.76];
    case "press":
      return [arm < 0.55 && elbow < 0.65, arm > 0.78 && elbow > 0.78];
    case "plank":
      return [
        false,
        vertical < 0.48 && alignment > 0.84 && elbow > 0.32 && elbow < 0.7,
      ];
    case "tee":
      return [
        false,
        arm > 0.42 && arm < 0.58 && elbow > 0.78 && vertical > 0.8,
      ];
    case "wall":
      return [false, knee > 0.35 && knee < 0.65 && vertical > 0.8];
  }
}
export function session(id) {
  let frames = [],
    stage = 0,
    previous = null,
    held = 0,
    reps = 0,
    seen = null,
    lastPhase = "",
    since = 0;
  return (measurement, time, spread = 0) => {
    if (!measurement || time - (frames.at(-1)?.time ?? time) > 450) {
      frames = [];
      stage = 0;
      previous = null;
      lastPhase = "";
      seen = null;
    }
    if (!measurement) return { reps, held, seen };
    frames.push({ time, measurement });
    while (frames[0].time < time - 2100) frames.shift();
    if (time - frames[0].time >= 1400 && frames.length >= 8) {
      seen = predict(
        model,
        frames.map((frame) => frame.measurement),
      );
    }
    const [ready, active] = endpoints(id, measurement, spread);
    const phase = ready ? "ready" : active ? "active" : "transition";
    if (lastPhase !== phase) {
      lastPhase = phase;
      since = time;
    }
    if (isHold(id)) {
      if (seen === id && active) {
        if (previous !== null) held += time - previous;
        previous = time;
      } else previous = null;
    } else if (time - since >= 65) {
      if (stage === 0 && ready) stage = 1;
      else if (stage === 1 && active) stage = 2;
      else if (stage === 2 && ready && seen === id) {
        reps++;
        stage = 1;
      } else if (ready && stage === 2 && seen !== null && seen !== id)
        stage = 1;
    }
    return { held, reps, seen, active };
  };
}
