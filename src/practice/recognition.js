import model from "./model.json" with { type: "json" };
import { predict, isHold } from "./features.js";

// Require an excursion and return. A model match alone cannot add a rep.
function endpoints(
  id,
  [
    knee,
    elbow,
    arm,
    vertical,
    wrist,
    alignment,
    footHeight,
    stance,
    ,
    slope,
    lean,
    asymmetry,
  ],
  spread,
) {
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
    case "row":
      return [elbow > 0.84 && arm > 0.22, elbow < 0.64 && vertical < 0.79];
    case "seated":
      return [elbow > 0.85 && arm > 0.35, elbow < 0.59 && vertical > 0.8];
    case "lat":
      return [arm > 0.74 && elbow > 0.72, arm < 0.42 && elbow < 0.49];
    case "hinge":
      return [vertical > 0.91, vertical < 0.73 && knee > 0.68];
    case "upright":
      return [arm < 0.16 && elbow > 0.81, arm > 0.33 && elbow < 0.47];
    case "straight":
      return [arm > 0.62 && elbow > 0.77, arm < 0.18 && elbow > 0.76];
    case "bridge":
      return [
        vertical < 0.14 && knee < 0.68,
        vertical > 0.31 && footHeight < -0.25 && knee < 0.74,
      ];
    case "split":
      return [knee > 0.82, knee < 0.66 && vertical > 0.8];
    case "extension":
      return [
        knee < 0.65 && vertical > 0.83,
        knee > 0.81 && footHeight > -0.39,
      ];
    case "legraise":
      return [
        footHeight < 0.46,
        footHeight > 0.88 && knee > 0.81 && vertical < 0.23,
      ];
    case "crunch":
      return [
        vertical < 0.15,
        vertical > 0.29 && knee < 0.68 && Math.abs(footHeight) < 0.22,
      ];
    case "floorpress":
      return [
        elbow < 0.64 && vertical < 0.22,
        elbow > 0.81 && wrist > 0.74 && vertical < 0.22,
      ];
    case "overhead":
      return [arm > 0.76 && elbow > 0.81, arm > 0.74 && elbow < 0.55];
    case "kickback":
      return [
        elbow < 0.66 && vertical < 0.71,
        elbow > 0.83 && arm < 0.26 && vertical < 0.71,
      ];
    case "calf":
      return [
        slope < 0.18 && knee > 0.82,
        slope > 0.35 && knee > 0.82 && vertical > 0.9,
      ];
    case "hamcurl":
      return [
        knee > 0.83 && vertical < 0.2,
        knee < 0.62 && footHeight > 0.42 && vertical < 0.22,
      ];
    case "abduction":
      return [
        stance < 0.73,
        stance > 1.02 && knee > 0.78 && vertical > 0.92 && lean < 0.25,
      ];
    case "sidebend":
      return [
        lean < 0.13 && vertical > 0.94,
        lean > 0.33 && knee > 0.78 && stance < 1.05,
      ];
    case "donkey":
      return [
        asymmetry < 0.27 && vertical < 0.3,
        asymmetry > 0.74 && vertical < 0.29 && knee < 0.75,
      ];
    case "superman":
      return [
        false,
        vertical < 0.47 &&
          knee > 0.83 &&
          footHeight > 0.13 &&
          arm > 0.75 &&
          elbow > 0.78,
      ];
    case "boat":
      return [
        false,
        vertical > 0.38 && vertical < 0.9 && footHeight > 0.47 && knee > 0.78,
      ];
    case "reverse":
      return [
        false,
        vertical < 0.64 &&
          elbow > 0.83 &&
          alignment > 0.83 &&
          knee > 0.84 &&
          wrist < -0.6,
      ];
    case "plank":
      return [
        false,
        vertical < 0.48 && alignment > 0.84 && elbow > 0.32 && elbow < 0.7,
      ];
    case "tee":
      return [
        false,
        arm > 0.4 &&
          arm < 0.66 &&
          Math.abs(wrist) < 0.24 &&
          elbow > 0.78 &&
          vertical > 0.8,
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
