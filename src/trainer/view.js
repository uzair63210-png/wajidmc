import { updateProfile } from "../planner/schedule.js";
import { lessons, equipment, available, tips } from "./library.js";
import { player, controls } from "./player.js";
import { catalog } from "./catalog.js";
import "./trainer.css";

const gearLabel = (l) => l.gear || "Bodyweight";
export function trainer(root, state, save, workout, initial) {
  let selected = lessons.find((l) => l.id === initial) ?? lessons[0],
    showAll = Boolean(initial);
  const practiceButton =
    '<button id="practice" class="directory" data-page="6">Camera practice · Reps & holds</button>';
  function setup() {
    root.innerHTML = `${practiceButton}<article class="setup"><div class="eyebrow">TRAINER SETUP</div><h2>What equipment do you have?</h2>
 <p>Pick everything available today. Bodyweight exercises are always included.</p>
 <form>${equipment.map((g) => `<label><input type="checkbox" value="${g}" ${state.gear?.includes(g) ? "checked" : ""}> ${g}</label>`).join("")}
 <button class="primary">Show my exercises</button><button type="button" class="plain">No equipment · Bodyweight only</button></form></article>`;
    function choose(gear) {
      state.gear = gear;
      if (state.preferences)
        updateProfile(state, { ...state.preferences, gear });
      save();
      showAll = false;
      if (!available(selected, gear)) selected = lessons[0];
      library();
    }
    root.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      choose(
        [...root.querySelectorAll(":checked")].map((input) => input.value),
      );
    };
    root.querySelector(".plain").onclick = () => choose([]);
  }
  function library() {
    const list = lessons.filter((l) => showAll || available(l, state.gear));
    root.innerHTML = `<div class="line trainer-title"><h2>Trainer</h2><button class="link" id="edit">Edit equipment</button></div>
 <p class="gear">Bodyweight${state.gear
   .filter((g) => equipment.includes(g))
   .map((g) => " · " + g)
   .join("")}</p>
 <div class="training-links">${practiceButton}<button class="directory" id="directory">Search 895 exercise guides</button></div><div class="studio"><article class="library"><button class="link" id="filter">${showAll ? "Show my exercises" : "Browse all exercises"}</button>
 <div class="choices">${list.map((l) => `<button aria-pressed="${l === selected}"><strong>${l.name}</strong><small>${gearLabel(l)}</small></button>`).join("")}</div></article>
 <article class="lesson"></article></div>`;
    root.querySelector("#directory").onclick = () => catalog(root, library);
    root.querySelector("#edit").onclick = setup;
    root.querySelector("#filter").onclick = () => {
      showAll = !showAll;
      if (!showAll && !available(selected, state.gear)) selected = lessons[0];
      library();
    };
    const buttons = root.querySelectorAll(".choices button");
    buttons.forEach(
      (b, i) =>
        (b.onclick = () => {
          selected = list[i];
          buttons.forEach((el) =>
            el.setAttribute("aria-pressed", String(el === b)),
          );
          detail();
        }),
    );
    detail();
  }
  function detail() {
    const l = selected,
      card = root.querySelector(".lesson");
    card.innerHTML = `<div class="line"><h2>${l.name}</h2><small>${gearLabel(l)}</small></div>
 <div class="stage"><canvas width="720" height="620" aria-label="${l.name} movement demonstration"></canvas>
 <div class="playback"><button></button><button class="speed">1×</button><input type="range" aria-label="Movement position" min="0" max="1000" value="0"></div>${controls}</div>
 <strong class="muscles">${l.primary}</strong><small>Also works ${l.support.toLowerCase()}</small>
 <ol>${l.steps.map((step) => "<li>" + step + "</li>").join("")}</ol><p class="tip"><strong>Form tip</strong> · ${tips[l.id]}</p>
 ${l.quest != null ? '<button class="primary">Train with camera</button>' : "<small>Practice only · " + (available(l, state.gear) ? "No XP awarded" : "Requires " + l.gear.toLowerCase()) + "</small>"}`;
    if (l.quest != null)
      card.querySelector(".primary").onclick = () => workout(l.quest);
    const slider = card.querySelector("input"),
      toggle = card.querySelector("button");
    const demonstrate = player(card, l.id);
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
  if (state.gear || initial) library();
  else setup();
}
