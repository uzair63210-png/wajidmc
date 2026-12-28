import { calculate, format, matchFoods } from "./nutrients.js";
import { photo } from "./photo.js";

function field(label, value) {
  const input = document.createElement("input");
  input.type = "number";
  input.min = "0.01";
  input.max = "100000";
  input.step = "any";
  input.required = true;
  input.value = value;
  input.setAttribute("aria-label", label);
  return input;
}

export function recipeEditor(root, foods, entry, onSave, back, summary) {
  const draft = entry
    ? structuredClone(entry)
    : { name: "", servings: 1, eaten: 1, ingredients: [] };
  const list = Array.from(foods.values());
  root.innerHTML = `<article class="recipe"><div class="line"><h2>${entry ? "Edit meal" : "Add meal"}</h2><button class="link" id="back">Cancel</button></div>
 <section id="photo"></section>
 <form>
 <label>Meal name<input maxlength="90" required id="dish" placeholder="e.g. Chicken and rice"></label>
 <h3>What went into the recipe?</h3>
 <p>Enter the amounts for the whole recipe, including oils and sauces. Match raw or cooked weights to the listing. For a quick estimate, select a single prepared dish.</p>
 <div id="ingredients"></div>
 <input type="search" id="search" placeholder="Search 7,793 foods, e.g. rice cooked" aria-label="Find ingredient" autocomplete="off">
 <div class="matches"></div>
 <div class="yields"><label>Servings made</label><label>Servings eaten</label></div>
 <section id="estimate"></section><button class="primary" disabled>Save meal</button><small class="notice" role="alert"></small>
 </form></article>`;
  const find = (selector) => root.querySelector(selector);
  find("#back").onclick = back;
  const dish = find("#dish"),
    search = find("#search"),
    matches = find(".matches"),
    form = find("form");
  dish.value = draft.name;
  photo(find("#photo"), (name) => {
    dish.value = name;
    search.value = name;
    search.oninput();
    search.focus();
  });
  function update() {
    const values = calculate(draft, foods);
    find("#estimate").innerHTML = values
      ? summary(values, "Your portion")
      : "<p>Add food and enter a valid portion. Servings eaten can’t exceed servings made.</p>";
    find(".primary").disabled = !values;
  }
  for (const [index, key] of ["servings", "eaten"].entries()) {
    const label = root.querySelectorAll(".yields label")[index];
    const input = field(label.textContent, draft[key]);
    label.append(input);
    input.oninput = () => {
      draft[key] = input.valueAsNumber;
      update();
    };
  }
  function renderIngredients() {
    const host = find("#ingredients");
    host.replaceChildren();
    for (const item of draft.ingredients) {
      const food = foods.get(item.id);
      const row = document.createElement("div");
      row.className = "ingredient";
      row.innerHTML =
        '<strong></strong><div><select aria-label="Portion unit"></select><button type="button" class="link">Remove</button></div><small></small>';
      row.querySelector("strong").textContent = food.name;
      const quantity = field("Quantity of " + food.name, item.quantity);
      const units = row.querySelector("select");
      units.before(quantity);
      units.add(new Option("Grams", "1"));
      for (const [label, g] of food.portions)
        units.add(new Option(label + " (" + g + " g)", g));
      units.value = String(item.unit);
      function amount() {
        item.quantity = quantity.valueAsNumber;
        item.unit = Number(units.value);
        const grams = item.quantity * item.unit;
        row.querySelector("small").textContent =
          grams > 0
            ? grams.toLocaleString("en-US", { maximumFractionDigits: 2 }) +
              " g · " +
              format((food.values[0] * grams) / 100, 0) +
              " in full recipe"
            : "Enter an amount";
        update();
      }
      quantity.oninput = amount;
      units.onchange = () => {
        quantity.value = units.selectedIndex === 0 ? 100 : 1;
        amount();
      };
      row.querySelector("button").onclick = () => {
        draft.ingredients = draft.ingredients.filter((i) => i !== item);
        renderIngredients();
      };
      host.append(row);
      amount();
    }
    update();
  }
  search.oninput = () => {
    matches.replaceChildren();
    if (!search.value.trim()) return;
    const results = matchFoods(list, search.value);
    if (!results.length)
      matches.textContent =
        "No match. Try a shorter name or add individual ingredients.";
    for (const food of results) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = food.name + " · " + food.values[0] + " kcal / 100 g";
      button.onclick = () => {
        draft.ingredients.push({ id: food.id, quantity: 100, unit: 1 });
        if (!dish.value.trim()) dish.value = food.name.slice(0, 90);
        search.value = "";
        matches.replaceChildren();
        renderIngredients();
        const amount = find(".ingredient:last-child input");
        amount.focus();
        amount.select();
      };
      matches.append(button);
    }
  };
  search.onkeydown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      matches.querySelector("button")?.focus();
    }
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    draft.name = dish.value.trim();
    if (!draft.name) {
      dish.focus();
      return;
    }
    if (!calculate(draft, foods)) return;
    if (!onSave(draft))
      find(".notice").textContent =
        "Unable to save to this browser. Check available storage.";
  };
  renderIngredients();
}
