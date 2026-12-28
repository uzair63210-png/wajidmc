import { moves, features, front, isHold, visible } from "./features.js";
import { session } from "./recognition.js";
import { camera } from "./camera.js";
import "./style.css";

export function practice(root, initial) {
  root.innerHTML = `<article class="practice">
 <div class="line"><h2>Camera practice</h2><span class="eyebrow">BETA</span></div>
 <p>Choose a movement. Keep your whole body in frame and pause briefly at each end of a rep.</p>
 <div class="practice-grid"><div>
 <label>Exercise<select id="practice-move">${[
   "Bodyweight",
   "Gym",
   "Back",
   "Legs & glutes",
   "Core",
   "Chest & triceps",
   "Static holds",
 ]
   .map(
     (group) =>
       `<optgroup label="${group}">${Object.entries(moves)
         .filter(([, m]) => m[1] === group)
         .map(([id, [title]]) => `<option value="${id}">${title}</option>`)
         .join("")}</optgroup>`,
   )
   .join("")}</select></label>
 <p class="practice-cue"></p>
 <div class="practice-readout"><strong>0</strong><span></span></div>
 <p role="status"></p>
 <button class="primary">Start camera</button>
 </div><div class="practice-preview"><span>Live view</span><video muted playsinline hidden></video><canvas hidden></canvas></div></div>
 <p>Practice only · No XP. The classifier learned from simulated poses. It can miss or confuse movements and cannot verify form, weights or equipment. Camera frames stay on this device.</p>
 </article>`;
  const select = root.querySelector("select"),
    button = root.querySelector(".primary"),
    status = root.querySelector("[role=status]"),
    video = root.querySelector("video"),
    canvas = root.querySelector("canvas"),
    number = root.querySelector(".practice-readout strong"),
    placeholder = root.querySelector(".practice-preview span");
  let controller;
  function stop(message = "Camera stopped. Start again for a new set.") {
    controller?.abort();
    controller = null;
    button.textContent = "Start camera";
    placeholder.hidden = false;
    video.hidden = canvas.hidden = true;
    status.textContent = message;
  }
  function reset() {
    stop("Start when you’re ready.");
    const id = select.value;
    number.textContent = "0";
    root.querySelector(".practice-readout span").textContent = isHold(id)
      ? "seconds held"
      : "reps";
    root.querySelector(".practice-cue").textContent = moves[id][2];
  }
  if (moves[initial]) select.value = initial;
  reset();
  select.onchange = reset;
  button.onclick = async () => {
    if (controller) return stop();
    if (!navigator.mediaDevices?.getUserMedia)
      return stop(
        "Camera access requires HTTPS or localhost and a supported browser.",
      );
    const id = select.value,
      track = session(id);
    controller = new AbortController();
    const { signal } = controller;
    function failed(error) {
      if (!signal.aborted)
        stop(
          error?.name === "NotAllowedError"
            ? "Camera blocked. Allow access in browser settings and try again."
            : "Tracking stopped. Check your camera and local model files, then try again.",
        );
    }
    function observe(points, time) {
      placeholder.hidden = true;
      video.hidden = canvas.hidden = false;
      const x =
        id === "split" &&
        ![23, 24, 25, 26, 27, 28].every((i) => visible(points[i]))
          ? null
          : features(points, front(id));
      const spread =
        x && id === "jack"
          ? Math.abs(points[27].x - points[28].x) /
            Math.max(1, Math.abs(points[11].x - points[12].x))
          : 0;
      const { seen, reps, held, active } = track(x, time, spread);
      number.textContent = String(isHold(id) ? Math.floor(held / 1000) : reps);
      const cue = !x
        ? "Step into view. Show your shoulders, arms, hips and feet."
        : !seen
          ? "Reading your movement…"
          : seen === id
            ? isHold(id)
              ? active
                ? "Hold detected · timing"
                : "Timer paused · reset your position"
              : "Tracking " + moves[id][0].toLowerCase()
            : moves[seen]
              ? "Looks like " +
                moves[seen][0].toLowerCase() +
                ". Check the selected exercise."
              : "Waiting for a clear movement.";
      if (status.textContent !== cue) status.textContent = cue;
    }
    number.textContent = "0";
    status.textContent = "Starting camera and local pose tracker…";
    button.textContent = "Stop camera";
    try {
      await camera(video, canvas, signal, observe, failed);
    } catch (error) {
      failed(error);
    }
  };
  const hide = () => {
    if (document.hidden && controller) stop();
  };
  const leave = () => stop();
  document.addEventListener("visibilitychange", hide);
  window.addEventListener("pagehide", leave);
  return () => {
    stop();
    select.onchange = button.onclick = null;
    document.removeEventListener("visibilitychange", hide);
    window.removeEventListener("pagehide", leave);
  };
}
