import { portrait } from "./face.js";
import { draw as fallback } from "./coach.js";

export const controls = `<div class="controls">
<label>Coach <select aria-label="Coach"><option>Male</option><option>Female</option></select></label>
<label>Rotate <input aria-label="Rotate" type="range" min="-180" max="180" value="0"></label>
<label>Zoom <input aria-label="Zoom" type="range" min="75" max="150" value="100"></label></div>`;

// Keep a separate canvas for the fallback because a WebGL canvas cannot switch to 2D.
export function player(root, id, muscles = [], rotation = 0) {
  const canvas = root.querySelector(".stage > canvas");
  const controls = root.querySelector(".controls");
  const [avatar, rotate, zoom] = controls.querySelectorAll("select,input");
  avatar.value = localStorage.getItem("coach") ?? "Male";
  rotate.value = rotation;
  let rig,
    t = 0,
    warning = false;
  const canDraw2D = [
    "squat",
    "jack",
    "push",
    "band",
    "calf",
    "chair",
    "curl",
    "raise",
  ].includes(id);
  const paint = () => {
    if (rig)
      rig.draw(t, {
        female: avatar.value === "Female",
        rotation: (rotate.value * Math.PI) / 180,
        zoom: zoom.value / 100,
        warning,
        muscles,
      });
    else if (id.startsWith("face-")) portrait(canvas, id, t);
    else if (canDraw2D) fallback(canvas, id, t);
  };
  controls.oninput = () => {
    localStorage.setItem("coach", avatar.value);
    paint();
  };
  controls.hidden = true;
  const webgl = document.createElement("canvas");
  webgl.width = 720;
  webgl.height = 620;
  webgl.setAttribute("aria-label", canvas.getAttribute("aria-label"));
  async function init() {
    try {
      const { createRig } = await import("./rig.js");
      if (!canvas.isConnected) return;
      rig = createRig(webgl, id);
      paint();
      canvas.replaceWith(webgl);
      controls.hidden = false;
      const observer = new MutationObserver(() => {
        if (!webgl.isConnected) {
          observer.disconnect();
          rig.dispose();
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    } catch (error) {
      rig?.dispose();
      rig = null;
      console.warn("Using 2D coach", error);
      if (!canDraw2D && !id.startsWith("face-") && canvas.isConnected) {
        const stage = canvas.closest(".stage");
        stage.textContent =
          "3D view needs WebGL. Follow the instructions below.";
      } else if (canvas.isConnected) paint();
    }
  }
  init();
  return (position, issue = false) => {
    t = position;
    warning = issue;
    paint();
  };
}
