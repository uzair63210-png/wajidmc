export const face = [
  {
    id: "face-smile",
    name: "Gentle smile",
    primary: "Zygomaticus major & minor",
    support: "cheek muscles",
    steps: [
      "Rest your jaw and let your lips meet softly.",
      "Lift both corners of your mouth into a small smile.",
      "Release fully. Repeat three times without clenching.",
    ],
    tip: "Keep your shoulders relaxed and breathe normally.",
  },
  {
    id: "face-brow",
    name: "Brow lift",
    primary: "Frontalis",
    support: "forehead",
    steps: [
      "Look straight ahead and soften your forehead.",
      "Lift both eyebrows gently without tilting your head.",
      "Relax between movements. Try three comfortable repetitions.",
    ],
    tip: "Avoid pushing on the skin or straining to lift higher.",
  },
  {
    id: "face-blink",
    name: "Soft blink",
    primary: "Orbicularis oculi",
    support: "eyelids",
    steps: [
      "Rest your gaze on a point in front of you.",
      "Let the eyelids meet naturally without squeezing.",
      "Open softly. Repeat at a comfortable pace.",
    ],
    tip: "Keep your brow still. Do not press on your eyes.",
  },
  {
    id: "face-cheek",
    name: "Cheek puff",
    primary: "Buccinator & orbicularis oris",
    support: "lips and cheeks",
    steps: [
      "Relax the jaw and close the lips gently.",
      "Hold a small amount of air inside your cheeks for a moment.",
      "Release softly. Take a normal breath before repeating.",
    ],
    tip: "Use light pressure and stop if uncomfortable.",
  },
];

// Lightweight close-up for devices without WebGL.
export function portrait(canvas, id, t) {
  const c = canvas.getContext("2d");
  c.clearRect(0, 0, 720, 620);
  function shape(x, y, w, h, color) {
    c.beginPath();
    c.fillStyle = color;
    c.ellipse(x, y, w, h, 0, 0, 2 * Math.PI);
    c.fill();
  }
  shape(360, 300, 183, 242, "#b0cbe0");
  shape(360, 123, 146, 74, "#243453");
  for (const s of [-1, 1]) {
    const x = 360 + s * 76;
    shape(x, 235 - (id === "face-brow" ? 36 * t : 0), 44, 8, "#233655");
    shape(x, 280, 34, id === "face-blink" ? 18 - 17 * t : 18, "#142441");
    shape(
      x + s * 39,
      375,
      50 + (id === "face-cheek" ? 45 * t : 0),
      48,
      "#ed9779",
    );
  }
  shape(360, 345, 17, 30, "#8ba6bf");
  const rise = id === "face-smile" ? 45 * t : 0;
  c.beginPath();
  c.strokeStyle = "#152744";
  c.lineWidth = 10;
  c.moveTo(295, 427 - rise);
  c.quadraticCurveTo(360, 438 + rise, 425, 427 - rise);
  c.stroke();
}
