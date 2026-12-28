import { animated } from "./rig/animated.js";
import { isHold } from "../practice/features.js";
import { extra } from "./supplement.js";
import { annotate, cues, regions, focus as targets } from "./anatomy.js";
import { guideDemo } from "./demo.js";
import { moves } from "../practice/features.js";
import "./catalog.css";
const label = {
  bands: "Resistance band",
  dumbbell: "Dumbbells",
  "body only": "Bodyweight",
};
const gear = (r) => label[r.equipment] ?? r.equipment;
const posterior = [
  "lats",
  "middle back",
  "lower back",
  "traps",
  "glutes",
  "calves",
  "triceps",
  "hamstrings",
  "neck",
];
const normalize = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
let cache;
async function load() {
  const results = await Promise.allSettled(
    ["/catalog.json", "/alternatives.json"].map(async (url) =>
      (await fetch(url)).json(),
    ),
  );
  const records = [...results[0].value, ...extra].map(annotate);
  return {
    records,
    byId: new Map(records.map((r) => [r.id, r])),
    neighbors: results[1].value ?? {},
  };
}
export async function catalog(root, back, state, initial) {
  root.innerHTML = `<article class="catalog"><button class="link" id="return">← Trainer</button><h2>Muscle explorer</h2><div class="areas"></div><div class="fields"></div><p role="status">Loading guides…</p><section></section></article>`;
  const host = root.querySelector(".catalog"),
    status = host.querySelector("p");
  host.querySelector("#return").onclick = back;
  try {
    cache ??= await load();
  } catch {
    status.textContent =
      "Unable to load guides. Reopen the library to try again.";
    return;
  }
  if (!host.isConnected) return;
  const { records, byId, neighbors } = cache;
  const fields = host.querySelector(".fields"),
    results = host.querySelector("section");
  fields.innerHTML =
    '<input type="search" aria-label="Search exercises" placeholder="Search by exercise or muscle">';
  const search = fields.firstChild;
  const areas = host.querySelector(".areas");
  let area = "";
  const groups = (r) => [
    ...r.primaryMuscles,
    ...r.secondaryMuscles,
    ...r.details,
  ];
  const select = (title, read) => {
    const field = document.createElement("select");
    field.setAttribute("aria-label", title);
    fields.append(field);
    function populate(list, allowed) {
      field.replaceChildren(new Option(title, ""));
      for (const v of [
        ...new Set(
          list.flatMap(read).filter((v) => !allowed || allowed.includes(v)),
        ),
      ].sort())
        field.add(new Option(label[v] ?? v, v));
    }
    populate(records);
    return {
      field,
      populate,
      match: (r) => !field.value || read(r).includes(field.value),
    };
  };
  const muscles = select("All muscles", groups),
    tools = select("All equipment", (r) => [r.equipment]),
    levels = select("All levels", (r) => [r.level]);
  const media = select("All guides", (r) => [
    ...(r.pattern ? ["Camera practice"] : []),
    ...(animated.includes(r.pattern)
      ? [isHold(r.pattern) ? "3D hold" : "3D movement"]
      : []),
  ]);
  for (const region of ["", ...Object.keys(regions)]) {
    const b = document.createElement("button");
    b.textContent = region || "Full body";
    b.setAttribute("aria-pressed", String(!region));
    b.onclick = () => {
      area = region;
      for (const other of areas.children)
        other.setAttribute("aria-pressed", String(b === other));
      search.value = "";
      muscles.populate(
        records,
        area ? [...regions[area], ...Object.keys(targets[area])] : null,
      );
      render();
    };
    areas.append(b);
  }
  function details(r, entry) {
    const focus =
      muscles.field.value && groups(r).includes(muscles.field.value)
        ? [muscles.field.value]
        : r.primaryMuscles;
    const rear = focus.some(
      (m) =>
        posterior.includes(m) ||
        (/rhomboid|trap[e]|latissimus|teres|spinae|multifidus|lumborum|posterior|gluteus|soleus|gastrocnemius|femoris$|semitendinosus|neck extensors|triceps/i.test(
          m,
        ) &&
          !m.startsWith("Vasti")),
    );
    const box = document.createElement("div");
    box.className = "guide-body";
    box.innerHTML = `<div class="guide-layout"><div class="guide-demo"></div>
 <div><small>${r.level} · ${gear(r)} · ${r.category}</small>
 <p>Primary · ${r.primaryMuscles.join(", ")}${r.secondaryMuscles.length ? "<br>Supporting · " + r.secondaryMuscles.join(", ") : ""}</p>
 <div class="areas"></div><ol></ol><p class="tip"></p></div></div>
 <div class="actions"></div>
 <h3>Alternative exercises</h3><select aria-label="Alternative equipment"></select><div class="substitutes"></div>`;
    entry.append(box);
    guideDemo(box.querySelector(".guide-demo"), r, focus, rear);
    for (const group of r.details) {
      const chip = document.createElement("button");
      chip.textContent = group;
      chip.onclick = () => {
        areas.firstChild.click();
        muscles.field.value = group;
        search.value = "";
        render();
      };
      box.querySelector(".areas").append(chip);
    }
    for (const step of r.instructions) {
      const li = document.createElement("li");
      li.textContent = step;
      box.querySelector("ol").append(li);
    }
    box.querySelector(".tip").textContent =
      r.category === "stretching"
        ? "Keep the stretch gentle and breathe normally. Avoid bouncing or forcing the end position."
        : cues[r.primaryMuscles[0]];
    function action(text, page) {
      const b = document.createElement("button");
      b.textContent = text;
      b.className = "directory";
      b.dataset.page = page;
      b.dataset.record = r.id;
      b.dataset.title = r.name;
      b.dataset.pattern = r.pattern ?? "";
      box.querySelector(".actions").append(b);
    }
    if (r.pattern) action("Camera practice · " + moves[r.pattern][0], 6);
    action("Teach my camera", 7);
    const alternatives = (neighbors[r.id] ?? [])
      .map((id) => byId.get(id))
      .filter(Boolean);
    const gearSelect = box.querySelector(
      'select[aria-label="Alternative equipment"]',
    );
    gearSelect.add(new Option("Any equipment", ""));
    gearSelect.add(new Option("My equipment", "mine"));
    for (const g of new Set(alternatives.map(gear)))
      gearSelect.add(new Option(g, g));
    function swaps() {
      const list = box.querySelector(".substitutes");
      list.replaceChildren();
      const filtered = alternatives.filter(
        (a) =>
          !gearSelect.value ||
          (gearSelect.value === "mine"
            ? ["Bodyweight", ...(state.gear ?? [])].includes(gear(a))
            : gearSelect.value === gear(a)),
      );
      const sameFocus = (a) => focus.some((m) => groups(a).includes(m));
      filtered.sort((a, b) => Number(sameFocus(b)) - Number(sameFocus(a)));
      for (const a of filtered) {
        const b = document.createElement("button");
        b.textContent = a.name + " · " + gear(a) + " · " + a.level;
        b.onclick = () => open(a.id);
        list.append(b);
      }
      if (!filtered.length)
        list.textContent =
          "No alternative here. Try a different equipment filter.";
    }
    gearSelect.onchange = swaps;
    swaps();
  }
  function render() {
    const q = normalize(search.value);
    const rows = records.filter(
      (r) =>
        (!area || r.areas.includes(area)) &&
        muscles.match(r) &&
        tools.match(r) &&
        levels.match(r) &&
        media.match(r) &&
        (!q ||
          normalize([r.name, ...groups(r), ...r.areas].join(" ")).includes(q)),
    );
    status.textContent =
      rows.length +
      " guides · Choose a movement for anatomy, technique and alternatives.";
    results.replaceChildren();
    for (const r of rows) {
      const entry = document.createElement("details"),
        name = document.createElement("summary");
      entry.dataset.id = r.id;
      name.textContent = r.name;
      entry.append(name);
      entry.ontoggle = () => {
        if (!entry.open) {
          entry.querySelector(".guide-body")?.remove();
          return;
        }
        for (const other of results.querySelectorAll("details[open]"))
          if (other !== entry) other.open = false;
        if (entry.childElementCount === 1) details(r, entry);
      };
      results.append(entry);
    }
    results.scrollTop = 0;
  }
  function open(id) {
    const r = byId.get(id);
    if (!r) return;
    let entry = results.querySelector('[data-id="' + CSS.escape(id) + '"]');
    if (!entry) {
      tools.field.value = levels.field.value = media.field.value = "";
      areas.firstChild.click();
      entry = results.querySelector('[data-id="' + CSS.escape(id) + '"]');
    }
    for (const other of results.querySelectorAll("details[open]"))
      other.open = false;
    entry.open = true;
    requestAnimationFrame(() => entry.scrollIntoView({ block: "start" }));
  }
  fields.oninput = render;
  render();
  if (initial) open(initial);
}
