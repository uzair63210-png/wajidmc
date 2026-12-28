import { day } from "../progress.js";
import { dateLabel } from "../dashboard.js";
import { recipeEditor } from "./recipe.js";
import { calculate, total, format, nutrients } from "./nutrients.js";
import "./diet.css";

let database;
function summary(values, title, goals = []) {
  return `<div class="eyebrow">${title}</div>
 <div class="metrics">${values
   .slice(0, 4)
   .map(
     (v, i) =>
       `<div><small>${nutrients[i][0]}</small><strong>${format(v, i)}</strong>${goals[i] ? `<progress max="${goals[i]}" value="${v}"></progress><small>Goal ${format(goals[i], i)}</small>` : ""}</div>`,
   )
   .join("")}</div>
 <details class="micro"><summary>More nutrients</summary>${values.map((v, i) => (i < 4 ? "" : `<div class="line">${nutrients[i][0]}<span>${format(v, i)}</span></div>`)).join("")}
 <small>Unknown means one or more ingredients lack this nutrient value.</small></details>`;
}

export async function diet(root) {
  root.innerHTML = '<div class="diet"><p>Loading USDA food data…</p></div>';
  const host = root.firstChild;
  let selected = day();
  const key = "ascend-diet-v1";
  let store;
  try {
    if (!database) {
      const rows = await (await fetch("/nutrition/foods.json")).json();
      database = new Map(
        rows.map((row) => [row.id, { ...row, search: row.name.toLowerCase() }]),
      );
    }
    store = JSON.parse(localStorage.getItem(key)) ?? { goals: [], days: {} };
  } catch {
    host.innerHTML =
      '<p>Couldn’t open the food diary. Check your connection and browser storage.</p><button class="link">Retry</button>';
    host.querySelector("button").onclick = () => diet(root);
    return;
  }
  if (!host.isConnected) return;
  function save(next) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      return false;
    }
    store = next;
    diary();
    return true;
  }
  function diary() {
    const meals = store.days[selected] ?? [];
    const values = meals.map((meal) => calculate(meal, database));
    host.innerHTML = `<div class="line"><h2>Food diary</h2><button class="link" id="goals">Daily targets</button></div>
 <div class="dates"><button aria-label="Previous day">‹</button><strong>${selected === day() ? "Today · " : ""}${dateLabel(selected)}</strong><button aria-label="Next day" ${selected >= day() ? "disabled" : ""}>›</button></div>
 <article class="overview">${summary(total(values), "Daily intake", store.goals)}</article>
 <article><div class="line"><h2>Meals</h2><button class="add">+ Add meal</button></div><section class="entries"></section>
 ${meals.length ? "" : '<div class="empty"><h3>Log your first meal</h3><p>Take a photo or build a recipe to estimate calories, protein and more.</p><button class="primary">Photo or recipe</button></div>'}
 </article><small>Estimates use USDA SR Legacy data. Your diary is stored in this browser.</small>`;
    const q = (selector) => host.querySelector(selector);
    const change = (rows) =>
      save({ ...store, days: { ...store.days, [selected]: rows } });
    function edit(i) {
      recipeEditor(
        host,
        database,
        meals[i],
        (draft) => {
          const rows = [...meals];
          rows[i] = draft;
          return change(rows);
        },
        diary,
        summary,
      );
    }
    host.querySelectorAll(".dates button").forEach(
      (b, i) =>
        (b.onclick = () => {
          selected += i ? 1 : -1;
          diary();
        }),
    );
    host
      .querySelectorAll(".add,.empty button")
      .forEach((b) => (b.onclick = () => edit(meals.length)));
    q("#goals").onclick = targets;
    meals.forEach((meal, i) => {
      const row = document.createElement("div");
      row.className = "entry";
      row.innerHTML =
        '<button><strong></strong><small></small></button><button class="link">Delete</button>';
      row.querySelector("strong").textContent = meal.name;
      row.querySelector("small").textContent =
        format(values[i][0], 0) +
        " · " +
        format(values[i][1], 1) +
        " protein · Edit";
      row.firstChild.onclick = () => edit(i);
      row.lastChild.onclick = () => {
        if (row.lastChild.textContent === "Delete")
          row.lastChild.textContent = "Confirm delete";
        else if (!change(meals.filter((_, j) => i !== j)))
          row.lastChild.textContent = "Retry";
      };
      q(".entries").append(row);
    });
  }
  function targets() {
    host.innerHTML = `<article><h2>Daily targets</h2><p>Enter your own daily targets. Leave any field empty to hide that goal.</p>
 <form>${nutrients
   .slice(0, 4)
   .map(
     ([label, unit], i) =>
       `<label>${label} (${unit})<input type="number" min="0.1" max="100000" step="any" value="${store.goals[i] ?? ""}"></label>`,
   )
   .join("")}
 <button class="primary">Save targets</button><button type="button" class="plain">Cancel</button><small role="alert"></small></form></article>`;
    host.querySelector(".plain").onclick = diary;
    host.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      const goals = [...host.querySelectorAll("input")].map((el) =>
        el.value ? el.valueAsNumber : null,
      );
      if (!save({ ...store, goals }))
        host.querySelector("[role=alert]").textContent =
          "Couldn’t save your targets.";
    };
  }
  diary();
}
