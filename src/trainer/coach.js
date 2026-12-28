// Coordinates are in a 360 × 310 stage. Every limb rotates around its joint.
const ink = "#101c34",
  skin = "#bdcee3",
  light = "#f4fbff",
  hot = "#ff785c",
  kit = "#326cec";
const polar = ([x, y], r, a) => [x + r * Math.sin(a), y + r * Math.cos(a)];
const radians = (degrees) => (degrees * Math.PI) / 180;

export function draw(canvas, id, t) {
  const c = canvas.getContext("2d");
  c.setTransform(2, 0, 0, 2, 0, 0);
  c.clearRect(0, 0, 360, 310);
  c.lineCap = "round";
  function oval([x, y], a, b, color, border = true) {
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
    if (border) {
      c.lineWidth = 1.6;
      c.strokeStyle = ink;
      c.stroke();
    }
  }
  function line(a, b, width, color) {
    c.beginPath();
    c.moveTo(...a);
    c.lineTo(...b);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function local(point, angle, fn) {
    c.save();
    c.translate(...point);
    c.rotate(angle);
    fn();
    c.restore();
  }
  // Taper the muscle toward its tendon and add a rim highlight.
  function limb(a, b, r, color = skin) {
    local(a, Math.atan2(a[0] - b[0], b[1] - a[1]), () => {
      const h = Math.hypot(a[0] - b[0], a[1] - b[1]);
      line([0, 0], [0, h], r * 1.22, ink);
      line([0, 0], [0, h], r, skin);
      c.beginPath();
      c.moveTo(-r * 0.7, 0);
      c.bezierCurveTo(-r * 1.25, h * 0.4, -r * 0.7, h * 0.68, -r * 0.42, h);
      c.quadraticCurveTo(0, h + r * 0.6, r * 0.46, h);
      c.bezierCurveTo(r * 0.52, h * 0.6, r * 1.4, h * 0.35, r * 0.65, 0);
      c.quadraticCurveTo(0, -r, -r * 0.7, 0);
      c.fillStyle = color;
      c.fill();
      c.strokeStyle = ink;
      c.lineWidth = 1.5;
      c.stroke();
      line([-r * 0.45, 4], [-r * 0.53, h * 0.36], 2, "#ffffff88");
    });
  }
  function torso(hip, angle, front) {
    local(hip, angle, () => {
      line([0, -73], [0, -93], 17, skin);
      oval([0, -32], front ? 22 : 17, 38, skin);
      for (let j = 0; j < 3; j++)
        for (const s of front ? [-1, 1] : [1])
          oval([s * 9, -40 + j * 11], 8, 6, light);
      for (const s of front ? [-1, 1] : [1])
        oval([s * 14, -62], 18, 17, id === "push" ? hot : light);
      oval([0, 0], front ? 24 : 19, 16, kit);
      line([-16, -9], [16, -9], 6, ink);
      oval([0, -101], 15, 20, skin);
      oval([0, -109], 16, 13, ink);
      line([-12, -103], [13, -103], 5, kit);
      line([front ? -8 : 6, -97], [front ? 8 : 14, -97], 4, ink);
      line([front ? -5 : 9, -97], [front ? 5 : 13, -97], 1.6, "#7cecff");
    });
  }
  function arm(a, b, d) {
    limb(a, b, 11, ["push", "curl", "band"].includes(id) ? hot : skin);
    oval(a, 13, 13, ["jack", "raise"].includes(id) ? hot : light);
    limb(b, d, 8);
    oval(d, 7, 8, skin);
    if (["curl", "raise"].includes(id))
      local(d, 0, () => {
        line([-13, 0], [13, 0], 4, light);
        for (const x of [-11, 11]) line([x, -8], [x, 8], 8, kit);
      });
  }
  function leg(h, k, a) {
    limb(k, a, 11, ["calf", "jack"].includes(id) ? hot : skin);
    limb(h, k, 16, ["chair", "squat"].includes(id) ? hot : skin);
    line(h, [h[0] * 0.7 + k[0] * 0.3, h[1] * 0.7 + k[1] * 0.3], 30, kit);
  }
  oval([180, 288], 125, 6, "#030a1a77", false);
  line([37, 287], [323, 287], 2, "#415880");
  if (id === "push") {
    // Solve a two-link elbow with the palm fixed to the floor.
    const wrist = [254, 278],
      ankle = [65, 277],
      dy = 85 - 49 * t;
    const shoulder = [65 + Math.sqrt(199 ** 2 - dy ** 2), 277 - dy];
    const angle = Math.acos(dy / 199);
    const hip = polar(shoulder, 74, -angle);
    const knee = polar(hip, 62, -angle);
    const dx = wrist[0] - shoulder[0],
      height = wrist[1] - shoulder[1],
      d = Math.hypot(dx, height);
    const offset = Math.sqrt(Math.max(0, 44 ** 2 - (d * d) / 4));
    const elbow = [
      shoulder[0] + dx / 2 - (height * offset) / d,
      shoulder[1] + height / 2 + (dx * offset) / d,
    ];
    leg(hip, knee, ankle);
    line(ankle, [55, 281], 11, ink);
    torso(hip, angle, false);
    arm(shoulder, elbow, wrist);
    line(wrist, [269, 281], 8, skin);
    return;
  }
  if (["squat", "chair"].includes(id)) {
    if (id === "chair") {
      for (const x of [80, 150]) line([x, 218], [x, 284], 7, "#6882ad");
      line([77, 218], [77, 133], 8, "#6882ad");
      line([76, 218], [156, 218], 10, kit);
    }
    const foot = [187, 274],
      knee = polar(foot, 60, Math.PI - radians(26 * t));
    const hip = polar(knee, 60, Math.PI + radians(82 * t));
    const angle = radians(32 * t),
      shoulder = polar(hip, 71, Math.PI - angle);
    leg(hip, knee, foot);
    line([182, 280], [208, 280], 13, ink);
    torso(hip, angle, false);
    oval([hip[0] - 7, hip[1]], 15, 13, hot);
    const elbow = polar(shoulder, 39, 1.35 + 0.22 * t);
    arm(shoulder, elbow, polar(elbow, 40, 1.65));
    return;
  }
  // A side view keeps the elbow fixed and shows flexion in the sagittal plane.
  if (id === "curl" || id === "band") {
    const shoulder = [175, 84],
      elbow = [177, 126],
      hand = polar(elbow, 41, radians(14 + 134 * t));
    leg([175, 154], [175, 214], [175, 274]);
    line([169, 280], [195, 280], 13, ink);
    torso([175, 154], 0, false);
    if (id === "band") line([189, 282], hand, 4, "#5be5ca");
    arm(shoulder, elbow, hand);
    return;
  }
  const jack = id === "jack",
    rise = id === "calf" ? 14 * t : 0;
  const split = jack ? 6 + 47 * t : 19;
  const hip = [
    180,
    274 -
      rise -
      Math.sqrt(120 ** 2 - (split - 12) ** 2) -
      (jack ? 18 * Math.sin(t * Math.PI) : 0),
  ];
  for (const s of [-1, 1]) {
    const h = [180 + s * 12, hip[1]],
      a = [
        180 + s * split,
        274 - rise - (jack ? 18 * Math.sin(t * Math.PI) : 0),
      ];
    leg(h, [(h[0] + a[0]) / 2, (h[1] + a[1]) / 2], a);
    line([a[0], a[1] + 4], [a[0] + s * 12, a[1] + 7 + rise], 12, ink);
  }
  torso(hip, 0, true);
  for (const s of [-1, 1]) {
    const shoulder = [180 + s * 32, hip[1] - 68];
    const lift = jack ? 145 * t : id === "raise" ? 80 * t : 0;
    const elbow = polar(shoulder, 40, s * radians(10 + lift));

    const hand = polar(elbow, 40, s * radians(8 + lift));

    arm(shoulder, elbow, hand);
  }
}
