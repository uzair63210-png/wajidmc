import { complete, required, rank, streak } from "./progress.js";
export const icon = (name) => `<i data-lucide="${name}"></i>`;
export const dateLabel = (d) =>
  new Date(d * 86400000).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
const figures = [
  '<circle cx="21" cy="5" r="3"/><path d="M19 11l-8 10 13 1-3 11h6M17 13h15M12 21l-5 10h6"/>',
  '<circle cx="31" cy="12" r="3"/><path d="M26 15L5 24H2M25 16l4 9h5M22 17l1 8h4"/>',
  '<circle cx="18" cy="7" r="3"/><path d="M4 6l7 8h14l7-8M18 14v8m-10 11 10-11 10 11"/>',
];
export function badge(letter) {
  return `<div class="badge"><span>${letter}</span></div>`;
}
export function dashboard(state) {
  const done = complete(state);
  const tasks = required(state);
  const rest = !tasks.length;
  const xp = Math.round(
    (tasks.reduce(
      (sum, e) => sum + Math.min(1, state.counts[e.index] / e.goal),
      0,
    ) *
      100) /
      Math.max(1, tasks.length),
  );
  return `<section class="hero"><div class="eyebrow"> <b></b> PLAYER STATUS</div>
 <h1>LEVEL <em>${state.level}</em></h1>
 <div class="xp"><div class="line"><span>${done ? 0 : xp} <small>/ 100 XP</small></span><small>LVL ${state.level + 1}</small></div>
 <progress value="${done ? 0 : xp}" max="100"></progress></div></section>
 <div class="grid"><article class="quest"><div class="line"><h2>${icon("swords")} Daily quest</h2><small class="timer">${icon("clock-3")} <span id="clock"></span></small></div>
 ${
   rest
     ? '<h3>Recovery day</h3><p>Your level and streak are protected. Take today off or explore the trainer.</p><button class="primary" data-page="3">Explore exercises</button>'
     : `
 <p class="sub">${done ? "Quest complete. Come back tomorrow!" : "Complete all exercises to level up."}</p>
 ${tasks.map((e) => `<button class="row" data-ex="${e.index}"><svg class="figure" viewBox="0 0 36 36">${figures[e.index]}</svg><strong>${e.name}${e.item ? `<small class="set-note">${e.item.sets} × ${e.item.reps} · ${e.item.rest}s rest</small>` : ""}</strong><span>${state.counts[e.index]} <small>/ ${e.goal} reps</small></span>${icon(state.counts[e.index] >= e.goal ? "check" : "chevron-right")}</button>`).join("")}
 <button class="primary" id="start" ${done ? "disabled" : ""}>${icon(done ? "check" : "scan-line")}${done ? "Quest complete" : xp ? "Resume workout" : "Start workout"} ${done ? "" : icon("arrow-right")}</button>
 <small class="center">${icon("camera")} Camera verification required</small>`
 }</article>
 <aside><button class="plan-link combat-link" data-page="8">${icon("swords")} 1v1 combat ${icon("chevron-right")}</button><button class="plan-link" data-page="4">${icon("calendar-days")} ${state.preferences ? "View training plan" : "Set goals & build my week"}${icon("chevron-right")}</button><article><div class="line"><h2>${icon("flame")} Streak</h2><strong class="blue">${streak(state)} ${streak(state) === 1 ? "day" : "days"}</strong></div>
 <div class="week">${Array.from({ length: 7 }, (_, i) => {
   const d =
     state.today - ((new Date(state.today * 86400000).getUTCDay() + 6) % 7) + i;
   const achieved = state.history.some((h) => h.date === d && h.change === 1);
   return `<div class="${d === state.today ? "today" : ""}">${"MTWTFSS"[i]}<div class="dot ${achieved ? "won" : ""}">${achieved ? icon("check") : ""}</div></div>`;
 }).join("")}</div></article>
 <article><div class="line"><h2>${icon("shield")} Hunter rank</h2><button data-page="2" class="link">All ranks ${icon("chevron-right")}</button></div>
 <div class="rank">${badge(rank(state.level))}<div><h3>${rank(state.level)}-Rank</h3><small>${state.level >= 26 ? "Highest rank reached" : "Next rank at level " + (6 + 5 * Math.floor((state.level - 1) / 5))}</small></div></div></article>
 <small class="note">${icon("info")} Each missed daily quest costs 1 level. Your level can’t drop below 1.</small></aside></div>`;
}
