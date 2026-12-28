const label = {
  bands: "Resistance band",
  dumbbell: "Dumbbells",
  "body only": "Bodyweight",
};
let records;
export async function catalog(root, back) {
  root.innerHTML =
    '<article class="catalog"><button class="link">← Coached exercises</button><h2>Exercise library</h2><div class="fields"></div><p role="status">Loading guides…</p><section></section></article>';
  const host = root.querySelector(".catalog"),
    status = host.querySelector("p");
  host.querySelector("button").onclick = back;
  try {
    records ??= await (await fetch("/catalog.json")).json();
  } catch {
    status.textContent =
      "Unable to load guides. Reopen the library to try again.";
    return;
  }
  if (!host.isConnected) return;
  const fields = host.querySelector(".fields");
  fields.innerHTML =
    '<input type="search" aria-label="Search exercises" placeholder="Search exercises">';
  const search = fields.firstChild;
  function filter(title, read) {
    const select = document.createElement("select");
    select.setAttribute("aria-label", title);
    select.add(new Option(title, ""));
    for (const v of [...new Set(records.flatMap(read))].sort())
      select.add(new Option(label[v] ?? v, v));
    fields.append(select);
    return (r) => !select.value || read(r).includes(select.value);
  }
  const filters = [
    filter("All muscles", (r) => [...r.primaryMuscles, ...r.secondaryMuscles]),
    filter("All equipment", (r) => [r.equipment]),
    filter("All levels", (r) => [r.level]),
  ];
  const results = host.querySelector("section");
  function render() {
    const rows = records.filter(
      (r) =>
        filters.every((match) => match(r)) &&
        r.name.toLowerCase().includes(search.value.toLowerCase().trim()),
    );
    status.textContent =
      rows.length + " guides · Free Exercise DB · Text only, no camera scoring";
    results.replaceChildren();
    for (const r of rows) {
      const entry = document.createElement("details");
      const add = (tag, content) => {
        const el = document.createElement(tag);
        el.textContent = content;
        entry.append(el);
        return el;
      };
      add("summary", r.name);
      entry.ontoggle = () => {
        if (!entry.open || entry.childElementCount > 1) return;
        add(
          "small",
          [r.level, label[r.equipment] ?? r.equipment, r.category].join(" · "),
        );
        add(
          "p",
          "Primary: " +
            r.primaryMuscles.join(", ") +
            (r.secondaryMuscles.length
              ? " · Supporting: " + r.secondaryMuscles.join(", ")
              : ""),
        );
        const ol = add("ol", "");
        r.instructions.forEach((step) => {
          const li = document.createElement("li");
          li.textContent = step;
          ol.append(li);
        });
        const alternatives = rows
          .filter((a) => a !== r && a.primaryMuscles[0] === r.primaryMuscles[0])
          .slice(0, 3);
        if (alternatives.length)
          add(
            "small",
            "Same muscle group: " + alternatives.map((a) => a.name).join(" · "),
          );
      };
      results.append(entry);
    }
  }
  fields.oninput = render;
  render();
}
