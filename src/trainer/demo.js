import { controls, player } from "./player.js";
import { animated } from "./rig/animated.js";
import { isHold, moves } from "../practice/features.js";

export const playback =
  '<div class="playback"><button></button><button class="speed">1×</button><input type="range" aria-label="Movement position" min="0" max="1000" value="0"></div>';

// Replace the stage when switching modes so the previous WebGL context and
// animation loop are released by the same cleanup used on page navigation.
export function guideDemo(host, record, focus, rear) {
  const id = record.pattern;
  const supported = animated.includes(id);
  const hold = supported && isHold(id);
  const label = hold ? "Hold pose" : "Movement";
  host.innerHTML = '<div class="demo-tabs"></div><div class="viewer"></div>';
  const tabs = host.firstChild;
  function display(mode) {
    for (const b of tabs.children)
      b.setAttribute("aria-pressed", String(b.textContent === mode));
    const viewer = host.lastChild;
    if (mode === "Hide") {
      viewer.replaceChildren();
      return;
    }
    const map = mode === "Muscle map";
    viewer.innerHTML = `<div class="stage"><canvas width="720" height="620" aria-label="${mode}"></canvas>${map || hold ? "" : playback}${controls}</div><small></small>`;
    viewer.querySelector("small").textContent = map
      ? "Highlighted region · " +
        focus.join(", ") +
        ". Deep muscles are projected onto the surface."
      : "Pattern · " +
        moves[id][0] +
        ". Follow the guide for exact grip and equipment.";
    const draw = player(
      viewer,
      map ? "anatomy" : id,
      focus,
      map && rear ? 180 : 0,
    );
    if (map || hold) draw(map ? 0 : 1);
    else animate(viewer, draw);
  }
  for (const mode of [...(supported ? [label] : []), "Muscle map", "Hide"]) {
    const b = document.createElement("button");
    b.textContent = mode;
    b.onclick = () => display(mode);
    tabs.append(b);
  }
  display(tabs.firstChild.textContent);
}
export function animate(card, demonstrate) {
  const slider = card.querySelector(".playback input"),
    toggle = card.querySelector(".playback button");
  let speed = 1;
  card.querySelector(".speed").onclick = (e) => {
    speed = speed === 1 ? 0.5 : 1;
    e.currentTarget.textContent = speed + "×";
  };
  let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches,
    position = 0,
    last = performance.now();
  function paint() {
    toggle.textContent = playing ? "Pause" : "Play";
    slider.value = Math.round(position * 1000);
    demonstrate(position);
  }
  // Resume at the scrubbed pose. Discard the loop when navigation replaces the canvas.
  let angle = 0;
  function tick(now) {
    if (!slider.isConnected || !playing) return;
    angle += (Math.min(80, now - last) * Math.PI * speed) / 1800;
    last = now;
    position = (1 - Math.cos(angle)) / 2;
    paint();
    frame = requestAnimationFrame(tick);
  }
  let frame;
  function play(value) {
    cancelAnimationFrame(frame);
    playing = value;
    last = performance.now();
    paint();
    if (playing) frame = requestAnimationFrame(tick);
  }
  slider.oninput = () => {
    position = Number(slider.value) / 1000;
    angle = Math.acos(1 - 2 * position);
    play(false);
  };
  toggle.onclick = () => play(!playing);
  play(playing);
}
