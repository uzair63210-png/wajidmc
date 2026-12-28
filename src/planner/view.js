import { accessories, focuses, groupOf } from "./accessories.js";
import { lessons, equipment } from "../trainer/library.js";
import {
  defaults,
  monday,
  weekdays,
  upcoming,
  restrictions,
  options,
  updateProfile,
} from "./schedule.js";
import { dateLabel } from "../dashboard.js";
const library = [...lessons, ...accessories];
const select = (label, key, values, p) =>
  `<label>${label}<select name="${key}">${values.map((v) => `<option ${v === p[key] ? "selected" : ""}>${v}</option>`).join("")}</select></label>`;
const checks = (label, key, values, chosen) =>
  `<fieldset><legend>${label}</legend>${values.map((v) => `<label><input type="checkbox" name="${key}" value="${v}" ${chosen.includes(v) ? "checked" : ""}>${v}</label>`).join("")}</fieldset>`;
export function planner(root, s, save, open) {
  function edit() {
    const p = s.preferences ?? { ...defaults, gear: s.gear ?? [] };
    root.innerHTML = `<article class="preferences"><div class="eyebrow">TRAINING PROFILE</div><h2>What’s your goal?</h2>
 <form><div class="fields">
 ${select("Main goal", "goal", ["General fitness", "Strength", "Build muscle", "Endurance", "Fat loss"], p)}
 ${select("Training focus", "focus", focuses, p)}
 ${select("Experience", "experience", ["Beginner", "Intermediate", "Advanced"], p)}
 ${select("Time available (minutes)", "minutes", [10, 20, 30], p)}
 ${select("Last week felt", "difficulty", ["Comfortable", "Too easy", "Too hard"], p)}</div>
 ${checks(
   "Training days",
   "days",
   weekdays,
   p.days.map((i) => weekdays[i]),
 )}
 ${checks("Equipment for coached sessions · leave blank for bodyweight", "gear", equipment, p.gear)}
 ${checks("Injuries or limitations · exclude movements that cause discomfort", "limits", Object.keys(restrictions), p.limits ?? [])}
 ${checks(
   "Other exercises to skip",
   "skip",
   library.map((l) => l.name),
   p.skip ?? [],
 )}
 <p role="alert"></p><button class="primary">Build my week</button></form></article>`;
    root.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      const data = new FormData(e.currentTarget),
        all = (k) => data.getAll(k);
      const limits = all("limits"),
        skip = all("skip");
      const preferences = {
        focus: data.get("focus"),
        goal: data.get("goal"),
        experience: data.get("experience"),
        minutes: Number(data.get("minutes")),
        difficulty: data.get("difficulty"),
        gear: all("gear"),
        days: all("days").map((d) => weekdays.indexOf(d)),
        limits,
        skip,
        avoid: [
          ...limits.flatMap((v) => restrictions[v]),
          ...library.filter((l) => skip.includes(l.name)).map((l) => l.id),
        ],
      };
      if (!preferences.days.length) {
        root.querySelector("[role=alert]").textContent =
          "Select at least one training day.";
        return;
      }
      updateProfile(s, preferences);
      save();
      show();
    };
  }
  function show(current = false) {
    const p = s.preferences,
      days = current ? s.week : upcoming(s);
    root.innerHTML = `<div class="line"><h2>${current ? "Current plan" : "Next week"}</h2><button class="link" id="settings">Edit plan</button></div>
 <p>${dateLabel(days[0].date)} – ${dateLabel(days.at(-1).date)} · ${current ? s.weekLabel : p.goal + " · Up to " + p.minutes + " min"}</p>
 ${s.week?.length ? '<button id="switch" class="link">' + (current ? "View next week" : "View current schedule") + "</button>" : ""}
 <p>New restrictions apply immediately. Other changes start next Monday. Rest days protect your streak. Only camera sets count toward XP.</p>
 ${!options(p).some((l) => l.quest != null) ? "<p>No camera exercises match your restrictions. Practice is optional and your level is protected.</p>" : ""}
 <article class="week-note"><div class="eyebrow">${days.filter((d) => d.items.length).length} TRAINING DAYS · ${days.reduce((n, d) => n + d.items.reduce((sum, item) => sum + item.sets, 0), 0)} SETS</div>
 <p>Start with easy movement and a light rehearsal. Leave a few comfortable reps in reserve. Rest longer if needed.</p>
 <div class="rest-clock" hidden><span role="timer"></span><button class="link">End rest</button></div></article>
 <div class="agenda">${days
   .map(
     (
       d,
     ) => `<article><div class="eyebrow">${weekdays[d.date - monday(d.date)]} · ${dateLabel(d.date)}</div>
 ${
   d.items.length
     ? d.items
         .map((item) => {
           const l = library.find((l) => l.id === item.id);
           return `<button data-guide="${l.id}"><strong>${l.name}</strong><small>${item.sets} × ${item.reps}${l.hold ? " sec" : " reps"} · ${groupOf(l)} · ${item.rest}s rest · ${l.quest == null ? "Optional" : "Camera"}</small></button>${d.date === s.today ? '<button class="rest-start" data-rest="' + item.rest + '">Start rest · ' + item.rest + "s</button>" : ""}`;
         })
         .join("")
     : "<p>Recovery day</p>"
 }</article>`,
   )
   .join("")}</div>`;
    const clock = root.querySelector(".rest-clock");
    let timer;
    function stop() {
      clearInterval(timer);
      clock.hidden = true;
    }
    clock.querySelector("button").onclick = stop;
    for (const button of root.querySelectorAll("[data-rest]"))
      button.onclick = () => {
        stop();
        const end = Date.now() + Number(button.dataset.rest) * 1000;
        clock.hidden = false;
        function tick() {
          const left = Math.ceil((end - Date.now()) / 1000);
          if (!clock.isConnected || left <= 0) clearInterval(timer);
          clock.querySelector("span").textContent =
            left > 0 ? "Rest · " + left + "s" : "Rest complete";
        }
        timer = setInterval(tick, 250);
        tick();
      };
    root.querySelector("#settings").onclick = edit;
    const toggle = root.querySelector("#switch");
    if (toggle) toggle.onclick = () => show(!current);
    root
      .querySelectorAll("[data-guide]")
      .forEach(
        (b) =>
          (b.onclick = () =>
            open(
              accessories.find((l) => l.id === b.dataset.guide) ??
                b.dataset.guide,
            )),
      );
  }
  if (s.preferences) show();
  else edit();
}
