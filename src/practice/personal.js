import { camera } from "./camera.js";
import { visible } from "./features.js";

// Normalize translation and size, retaining pose direction and left/right
// asymmetry. The same camera angle is needed for teaching and practice.
const joints = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
export function snapshot(points) {
  if (!joints.every((i) => visible(points[i]))) return null;
  const { x, y } = points[23];
  const scale = Math.hypot(points[11].x - x, points[11].y - y);
  if (scale < 24) return null;
  return joints.flatMap((i) => [
    (points[i].x - x) / scale,
    (points[i].y - y) / scale,
  ]);
}
const distance = (a, b) =>
  Math.sqrt(a.reduce((sum, x, i) => sum + (x - b[i]) ** 2, 0) / a.length);
export function fit(frames) {
  const center = frames[0].map(
    (_, i) => frames.reduce((sum, r) => sum + r[i], 0) / frames.length,
  );
  const error = Math.max(...frames.map((f) => distance(f, center)));
  if (error > 0.12) return null;
  return { center, radius: Math.max(0.065, error * 1.5) };
}
export function matcher({ start, end }) {
  let phase = 0,
    since = null,
    last = null,
    reps = 0,
    ms = 0;
  return (x, time) => {
    if (!x || (last != null && time - last > 450)) {
      phase = 0;
      since = null;
      last = null;
    }
    const target = phase === 1 ? end : start;
    const good = x && distance(x, target.center) <= target.radius;
    if (!good) since = null;
    else {
      since ??= time;
      if (!end) {
        if (since !== time) ms += time - last;
      } else if (time - since >= 150) {
        if (phase === 2) {
          reps++;
          phase = 1;
        } else phase++;
        since = null;
      }
    }
    last = time;
    return { reps, ms, phase, good };
  };
}

export function personal(host, exercise) {
  const key = "pose-v1:" + exercise.id;
  let model = JSON.parse(localStorage.getItem(key)),
    controller,
    observe;
  host.innerHTML = `<article class="practice"><h2></h2><p>Teach your own starting position and end position, or a single hold. Stand back so the camera can see your whole body. Use the same view each time.</p>
 <div class="practice-grid"><div>
 <label>Practice type<select><option value="rep">Repetitions</option><option value="hold">Timed hold</option></select></label>
 <h3 role="status"></h3><p class="instruction"></p>
 <button class="primary">Teach positions</button>
 <button class="plain run">Practice saved pattern</button><button class="plain erase">Forget pattern</button></div>
 <div class="practice-preview"><video muted playsinline></video><canvas></canvas></div></div>
 <p>Only average joint positions are saved here. This checks similarity to your examples, not technique or equipment. Use unloaded, comfortable poses. Small movements such as finger or neck exercises may be too subtle to distinguish.</p></article>`;
  const q = (s) => host.querySelector(s);
  q("h2").textContent = exercise.name;
  const teach = q(".primary"),
    run = q(".run"),
    erase = q(".erase"),
    status = q("h3"),
    hint = q(".instruction"),
    type = q("select");
  function stop(message = "") {
    controller?.abort();
    controller = null;
    status.textContent = message;
    run.hidden = erase.hidden = !model;
    teach.textContent = model ? "Retrain positions" : "Teach positions";
    type.disabled = false;
    hint.textContent = model
      ? "Saved pattern · " + (model.end ? "Repetitions" : "Timed hold")
      : "A countdown gives you time to get into position.";
  }
  stop();
  function learn() {
    let start,
      deadline,
      frames = [];
    return (x, time) => {
      deadline ??= time + 5000;
      const instruction = start
        ? "End position"
        : type.value === "rep"
          ? "Start position"
          : "Hold position";
      if (time < deadline) {
        status.textContent =
          instruction + " · " + Math.ceil((deadline - time) / 1000);
        return;
      }
      if (!x) {
        status.textContent = "Keep your whole body in frame";
        frames = [];
        return;
      }
      status.textContent = "Hold still…";
      frames.push(x);
      if (frames.length < 8) return;
      const position = fit(frames);
      frames = [];
      if (!position) {
        status.textContent = "Hold steady and try again";
        deadline = time + 2000;
        return;
      }
      if (!start && type.value === "rep") {
        start = position;
        deadline = time + 5000;
        return;
      }
      if (
        start &&
        distance(start.center, position.center) <
          Math.max(0.14, start.radius + position.radius)
      )
        return stop("Positions too similar. Try a clearer angle.");
      const next = start ? { start, end: position } : { start: position };
      try {
        localStorage.setItem(key, JSON.stringify(next));
        model = next;
        stop("Pattern saved");
      } catch {
        stop("Browser storage unavailable");
      }
    };
  }
  function practice() {
    const check = matcher(model);
    return (x, time) => {
      const r = check(x, time);
      status.textContent = model.end
        ? r.reps + " reps"
        : (r.ms / 1000).toFixed(1) + " seconds";
      hint.textContent = !x
        ? "Show your whole body"
        : model.end
          ? r.phase === 1
            ? "Move to end position"
            : "Return to start"
          : r.good
            ? "Timing hold"
            : "Match saved pose to resume";
    };
  }
  async function begin(training) {
    if (controller) return stop("Stopped");
    observe = training ? learn() : practice();
    controller = new AbortController();
    const signal = controller.signal;
    teach.textContent = "Stop";
    type.disabled = run.hidden = erase.hidden = true;
    status.textContent = "Starting camera…";
    hint.textContent = "No video is saved.";
    const failed = () => {
      if (!signal.aborted)
        stop("Camera unavailable. Check permission and try again.");
    };
    try {
      await camera(
        q("video"),
        q("canvas"),
        signal,
        (points, time) => observe(snapshot(points), time),
        failed,
      );
    } catch {
      failed();
    }
  }
  teach.onclick = () => begin(true);
  run.onclick = () => begin(false);
  erase.onclick = () => {
    localStorage.removeItem(key);
    model = null;
    stop("Pattern removed");
  };
  const leave = () => {
    if (controller) stop("Camera stopped");
  };
  document.addEventListener("visibilitychange", leave);
  window.addEventListener("pagehide", leave);
  return () => {
    leave();
    document.removeEventListener("visibilitychange", leave);
    window.removeEventListener("pagehide", leave);
  };
}
