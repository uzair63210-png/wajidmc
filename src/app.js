import { arena } from "./arena/view.js";
import { personal } from "./practice/personal.js";
import { planner } from "./planner/view.js";
import { controls, player } from "./trainer/player.js";
import { lessons } from "./trainer/library.js";
import "./upgrade.css";
import { trainer } from "./trainer/view.js";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "./style.css";
import { diet } from "./nutrition/view.js";
import { practice } from "./practice/index.js";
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
  CalendarDays,
  Utensils,
} from "lucide";
import {
  advance,
  complete,
  day,
  targets,
  required,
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
  CalendarDays,
  Utensils,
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
let leavePractice;
function render(guide) {
  leavePractice?.();
  leavePractice = undefined;
  save();
  profile.title = state.name;
  profile.textContent = state.name.slice(0, 1).toUpperCase();
  document.querySelector("nav").innerHTML = [
    "Dashboard",
    "History",
    "Ranks",
    "Trainer",
    "Plan",
    "Diet",
    "Combat",
  ]
    .map(
      (title, i) =>
        `<button data-page="${i === 6 ? 8 : i}" class="${(page === 8 ? 6 : page >= 6 ? 3 : page) === i ? "selected" : ""}">${icon(["layout-dashboard", "history", "trophy", "dumbbell", "calendar-days", "utensils", "swords"][i])}${title}</button>`,
    )
    .join("");
  if (page === 8) leavePractice = arena(main, state.preferences?.avoid ?? []);
  else if (page === 6 || page === 7) {
    leavePractice =
      page === 7
        ? personal(main, { name: guide.title, id: guide.record })
        : practice(main, guide?.pattern);
    const back = document.createElement("button");
    back.dataset.page = "3";
    back.className = "directory";
    back.textContent = guide?.record ? "Back to exercise" : "Back to trainer";
    if (guide?.record) back.dataset.record = guide.record;
    main.prepend(back);
  } else if (page === 5) diet(main);
  else if (page === 4)
    planner(main, state, save, (id) => {
      page = 3;
      render(id);
    });
  else if (page === 3) trainer(main, state, save, workout, guide);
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
  dialog.classList.remove("live");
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
  const e = targets(state)[i];
  const practice = !e.goal;
  const goal = e.goal || [10, 5, 15][i];
  let n = practice ? 0 : state.counts[i];
  const remaining = () =>
    required(state).find((task) => state.counts[task.index] < task.goal)
      ?.index ?? -1;
  modal(`<h2>${e.name}</h2><p>${e.cue}</p><div class="paired"><div class="feed"><video muted playsinline></video><canvas></canvas></div>
 <div class="stage"><canvas width="720" height="620" aria-label="Pace coach"></canvas>${controls}</div></div>
 <label class="sound"><input type="checkbox" checked> Spoken cues</label>
 <h3 id="reps">${n} / ${goal}${practice ? " · Practice only" : ""}</h3><p id="status" role="status">Video stays on this device.</p>
 <button class="primary" id="enable">Enable camera</button>`);
  const enable = dialog.querySelector("#enable"),
    status = (message) =>
      (dialog.querySelector("#status").textContent = message);
  if (n >= goal) {
    enable.remove();
    status("Exercise complete");
    return;
  }
  const cue = player(dialog, lessons.find((l) => l.quest === i).id);
  enable.onclick = async () => {
    const controller = (session = new AbortController());
    enable.hidden = true;
    dialog.classList.add("live");

    const sound = dialog.querySelector(".sound input");
    const show = (message, issue) => {
      status(message);
      dialog.querySelector("#status").classList.toggle("warning", !!issue);
    };
    let nextVoice = 0;
    function guide(position, issue) {
      cue(position, Boolean(issue));
      if (
        issue &&
        sound.checked &&
        window.speechSynthesis &&
        performance.now() > nextVoice
      ) {
        speechSynthesis.speak(new SpeechSynthesisUtterance(issue));
        nextVoice = performance.now() + 6000;
      }
    }
    controller.signal.addEventListener("abort", () =>
      window.speechSynthesis?.cancel(),
    );
    status("Waiting for camera…");
    const onRep = () => {
      refresh();
      if (controller.signal.aborted) return;
      n++;
      if (!practice) {
        record(state, i);
        save();
        if (page === 0) render();
      }
      dialog.querySelector("#reps").textContent =
        n + " / " + goal + (practice ? " · Practice only" : "");
      if (n >= goal || (e.item && n % e.item.reps === 0)) {
        controller.abort();
        if (practice) {
          modal("<h2>Practice complete</h2><p>No XP awarded.</p>");
          return;
        }
        if (n < goal) {
          modal(
            `<h2>Set complete</h2><p>Rest for ${e.item.rest} seconds before the next set.</p><button class="primary">Next set</button>`,
          );
          dialog.querySelector(".primary").onclick = () => workout(i);
          return;
        }
        const next = remaining();
        modal(
          `<h2>${next < 0 ? "Level up! Level " + state.level : e.name + " complete"}</h2><p>${next < 0 ? "Daily quest complete. You earned 100 XP." : "Up next: " + targets(state)[next].name}</p><button class="primary">${next < 0 ? "Done" : "Continue"}</button>`,
        );
        dialog.querySelector(".primary").onclick =
          next < 0 ? closeModal : () => workout(next);
      }
    };
    try {
      await track(
        dialog.querySelector("video"),
        dialog.querySelector(".feed canvas"),
        i,
        controller.signal,
        onRep,
        show,
        guide,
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
    render(button.dataset.record ? { ...button.dataset } : undefined);
  }
  if (button.dataset.ex !== undefined) workout(Number(button.dataset.ex));
  if (button.id === "start" && !complete(state)) {
    const task = required(state).find((e) => state.counts[e.index] < e.goal);
    if (task) workout(task.index);
  }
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
