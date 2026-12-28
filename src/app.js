import { trainer } from "./trainer/view.js";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "./style.css";
import {
  createIcons,
  LayoutDashboard,
  History,
  Trophy,
  Flame,
  Clock3,
  ScanLine,
  ChevronRight,
  ArrowRight,
  Check,
  X,
  Info,
  Shield,
  LockKeyhole,
  Swords,
  Camera,
  Dumbbell,
} from "lucide";
import {
  advance,
  complete,
  day,
  exercises,
  fresh,
  rank,
  ranks,
  record,
} from "./progress.js";
import { track } from "./tracking/session.js";

const icons = {
  LayoutDashboard,
  History,
  Trophy,
  Flame,
  Clock3,
  ScanLine,
  ChevronRight,
  ArrowRight,
  Check,
  X,
  Info,
  Shield,
  LockKeyhole,
  Swords,
  Camera,
  Dumbbell,
};
import { icon, dashboard, badge, dateLabel } from "./dashboard.js";
const main = document.querySelector("main"),
  dialog = document.querySelector("dialog"),
  profile = document.querySelector("#profile");
const key = "ascend-v1";
const state = JSON.parse(localStorage.getItem(key)) ?? fresh();
let page = 0,
  session;
const save = () => localStorage.setItem(key, JSON.stringify(state));
function render() {
  save();
  profile.title = state.name;
  profile.textContent = state.name.slice(0, 1).toUpperCase();
  document.querySelector("nav").innerHTML = [
    "Dashboard",
    "History",
    "Ranks",
    "Trainer",
  ]
    .map(
      (title, i) =>
        `<button data-page="${i}" class="${page === i ? "selected" : ""}">${icon(["layout-dashboard", "history", "trophy", "dumbbell"][i])}${title}</button>`,
    )
    .join("");
  if (page === 3) trainer(main, state, save, workout);
  else
    main.innerHTML =
      page === 0
        ? dashboard(state)
        : page === 1
          ? `<article><h2>Quest history</h2>${state.history.map((h) => `<div class="row">${dateLabel(h.date)} · ${h.missed ? h.missed + " missed" : "Completed"}<strong>${h.change > 0 ? "+" : ""}${h.change} LVL</strong></div>`).join("") || "<p>Your completed and missed quests will appear here.</p>"}</article>`
          : `<article><h2>Hunter ranks</h2>${ranks.map((r, i) => `<div class="row">${badge(r)}<strong>${r}-Rank</strong> Level ${1 + i * 5} ${state.level < i * 5 + 1 ? icon("lock-keyhole") : rank(state.level) === r ? "Current" : icon("check")}</div>`).join("")}</article>`;
  createIcons({ icons });
  clock();
}
function clock() {
  const now = new Date(),
    el = document.querySelector("#clock");
  if (el) {
    const midnight = new Date(now).setHours(24, 0, 0, 0);
    el.textContent = new Date(midnight - now).toISOString().slice(11, 19);
  }
}
function refresh() {
  if (day() > state.today) {
    closeModal();
    advance(state);
    render();
  }
}
function closeModal() {
  session?.abort();
  dialog.close();
  dialog.innerHTML = "";
}
function modal(content) {
  closeModal();
  dialog.innerHTML =
    `<button aria-label="Close" class="close">${icon("x")}</button>` + content;
  dialog.querySelector(".close").onclick = closeModal;
  createIcons({ icons });
  dialog.showModal();
}
function workout(i) {
  const e = exercises[i];
  modal(`<h2>${e.name}</h2><p>${e.cue}</p><div class="feed"><video muted playsinline></video><canvas></canvas></div>
 <h3 id="reps">${state.counts[i]} / ${e.goal}</h3><p id="status" role="status">Video stays on this device.</p>
 <button class="primary" id="enable">Enable camera</button>`);
  const enable = dialog.querySelector("#enable"),
    status = (message) =>
      (dialog.querySelector("#status").textContent = message);
  if (state.counts[i] === e.goal) {
    enable.remove();
    status("Exercise complete");
    return;
  }
  enable.onclick = async () => {
    const controller = (session = new AbortController());
    enable.hidden = true;
    status("Waiting for camera…");
    const onRep = () => {
      refresh();
      if (controller.signal.aborted) return;
      record(state, i);
      render();
      dialog.querySelector("#reps").textContent =
        state.counts[i] + " / " + e.goal;
      if (state.counts[i] === e.goal) {
        controller.abort();
        const next = exercises.findIndex(
          (item, j) => state.counts[j] < item.goal,
        );
        modal(
          `<h2>${next < 0 ? "Level up! Level " + state.level : e.name + " complete"}</h2><p>${next < 0 ? "Daily quest complete. You earned 100 XP." : "Up next: " + exercises[next].name}</p><button class="primary">${next < 0 ? "Done" : "Continue"}</button>`,
        );
        dialog.querySelector(".primary").onclick =
          next < 0 ? closeModal : () => workout(next);
      }
    };
    try {
      await track(
        dialog.querySelector("video"),
        dialog.querySelector("canvas"),
        i,
        controller.signal,
        onRep,
        status,
      );
    } catch (error) {
      if (controller.signal.aborted) return;
      controller.abort();
      status(
        !navigator.mediaDevices
          ? "Use HTTPS or localhost to enable camera access."
          : error.name === "NotAllowedError"
            ? "Allow camera access in your browser settings, then retry."
            : "Could not start tracking. Check your camera and connection.",
      );
      enable.textContent = "Retry";
      enable.hidden = false;
    }
  };
}
document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  refresh();
  if (button.dataset.page !== undefined) {
    page = Number(button.dataset.page);
    render();
  }
  if (button.dataset.ex !== undefined) workout(Number(button.dataset.ex));
  if (button.id === "start" && !complete(state))
    workout(exercises.findIndex((e, i) => state.counts[i] < e.goal));
});
profile.onclick = () => {
  modal(
    '<h2>Player profile</h2><form><label>Hunter name<input required maxlength="24"></label><button class="primary">Save</button></form>',
  );
  const input = dialog.querySelector("input");
  input.value = state.name;
  dialog.querySelector("form").onsubmit = (event) => {
    event.preventDefault();
    state.name = input.value.trim() || "Hunter";
    closeModal();
    render();
  };
};
dialog.oncancel = closeModal;
document.onvisibilitychange = () => {
  if (document.hidden && session && !session.signal.aborted) closeModal();
  refresh();
};
window.onpagehide = closeModal;
advance(state);
render();
setInterval(() => {
  refresh();
  clock();
}, 1000);
