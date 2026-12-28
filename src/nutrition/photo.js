import { identify } from "./vision.js";

// Decode once and downsample before passing pixels into the local model.
// Never include photo bytes or filenames in the saved diary.
export function photo(host, onChoice) {
  host.innerHTML = `<div class="photo-box">
 <img hidden alt="Selected meal">
 <div><h3>What’s on your plate?</h3><p>Choose a food photo for suggestions. Your image stays on this device.</p>
 <div class="photo-actions">
 <button type="button">Take photo</button><button type="button">Upload photo</button>
 </div>
 <input type="file" hidden accept="image/*" capture="environment" aria-label="Camera">
 <input type="file" hidden accept="image/*" aria-label="Photo file">
 </div></div><small role="status"></small><div class="suggestions"></div>`;
  const preview = host.querySelector("img"),
    status = host.querySelector("small"),
    choices = host.querySelector(".suggestions");
  let current = 0;
  host.querySelectorAll("input").forEach((input, i) => {
    host.querySelectorAll("button")[i].onclick = () => input.click();
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      const job = ++current;
      input.value = "";
      choices.replaceChildren();
      preview.hidden = true;
      status.textContent = "Reading photo…";
      const url = URL.createObjectURL(file);
      try {
        const image = new Image();
        image.src = url;
        await image.decode();
        if (current !== job || !host.isConnected) return;
        const canvas = document.createElement("canvas");
        const size = Math.min(image.naturalWidth, image.naturalHeight);
        canvas.width = canvas.height = 448;
        canvas
          .getContext("2d")
          .drawImage(
            image,
            (image.naturalWidth - size) / 2,
            (image.naturalHeight - size) / 2,
            size,
            size,
            0,
            0,
            448,
            448,
          );
        preview.src = canvas.toDataURL("image/jpeg", 0.8);
        preview.hidden = false;
        status.textContent = "Checking the dish on this device…";
        const matches = await identify(canvas);
        if (job !== current || !host.isConnected) return;
        status.textContent = matches.length
          ? "Which dish looks right? Pick a suggestion or type your own name below."
          : "No confident match. Enter your meal below.";
        for (const { name } of matches) {
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = name;
          button.onclick = () => {
            choices
              .querySelectorAll("button")
              .forEach((b) =>
                b.setAttribute("aria-pressed", String(b === button)),
              );
            onChoice(name);
          };
          choices.append(button);
        }
      } catch {
        if (job === current)
          status.textContent =
            "Couldn’t analyze that photo. Try a different image or enter the recipe below.";
      } finally {
        URL.revokeObjectURL(url);
      }
    };
  });
}
