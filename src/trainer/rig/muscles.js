// A surface atlas, with deep muscles shown as projections on the suit.
// Each patch may be selected by broad group or by specific anatomical name.
export function anatomy({ oval, color, active, torso, trunk, skin }) {
  const tendon = color(0x7188a8),
    fascia = color(0xeaf2fc),
    shadow = color(0x354b68),
    fiber = color(0xb2c3da);
  const patches = [];
  function patch(g, broad, detail, material, ...values) {
    const m = oval(g, material, ...values);
    patches.push({ m, broad, detail, material });
    return m;
  }
  function select(groups) {
    for (const { m, broad, detail, material } of patches) {
      const on = groups.includes(broad) || groups.includes(detail);
      m.material = on ? active : material;
      m.renderOrder = on ? 1 : 0;
    }
  }
  oval(torso, shadow, 0, 0.26, 0, 0.134, 0.288, 0.106);
  oval(torso, shadow, 0, 0.445, -0.004, 0.195, 0.139, 0.119);
  oval(torso, skin, 0, 0.574, 0, 0.064, 0.102, 0.063);
  function half(s, { thigh, leg, upper, forearm }) {
    function front(broad, detail, mat, x, y, z, w, h, d, r = 0) {
      const m = patch(torso, broad, detail, mat, s * x, y, z, w, h, d);
      m.rotation.z = r * s;
      return m;
    }
    front(
      "neck",
      "Deep neck flexors",
      skin,
      0.018,
      0.584,
      0.052,
      0.018,
      0.068,
      0.015,
      -0.15,
    );
    front(
      "neck",
      "Lateral neck muscles",
      skin,
      0.047,
      0.598,
      0.029,
      0.012,
      0.065,
      0.015,
      -0.39,
    );
    front(
      "neck",
      "Neck extensors",
      skin,
      0.036,
      0.598,
      -0.037,
      0.022,
      0.062,
      0.021,
      0.12,
    );
    // Chest, abdominal wall and rib cage
    front(
      "chest",
      "Upper pectorals",
      fiber,
      0.1,
      0.516,
      0.073,
      0.109,
      0.042,
      0.054,
      0.078,
    );
    front(
      "chest",
      "Sternal pectorals",
      fascia,
      0.094,
      0.456,
      0.08,
      0.096,
      0.067,
      0.062,
      0.11,
    );
    for (let i = 0; i < 4; i++) {
      front(
        "abdominals",
        "Rectus abdominis",
        i === 3 ? fiber : fascia,
        0.041,
        0.352 - 0.065 * i,
        0.092,
        0.04,
        0.034,
        0.029,
        -0.06,
      );
    }
    front(
      "abdominals",
      "Transverse abdominis",
      tendon,
      0.081,
      0.164,
      0.043,
      0.024,
      0.099,
      0.05,
      -0.55,
    );
    front(
      "abdominals",
      "Obliques",
      fiber,
      0.108,
      0.255,
      0.042,
      0.031,
      0.111,
      0.042,
      -0.24,
    );
    for (let n = 0; n < 4; n++)
      front(
        "chest",
        "Serratus anterior",
        fiber,
        0.14 - 0.007 * n,
        0.39 - 0.026 * n,
        0.05,
        0.02,
        0.045,
        0.031,
        -0.86,
      );
    // Scapula and upper and lower back
    front(
      "traps",
      "Upper trapezius",
      fiber,
      0.094,
      0.546,
      -0.031,
      0.117,
      0.043,
      0.067,
      -0.31,
    );
    front(
      "traps",
      "Middle trapezius",
      fascia,
      0.073,
      0.486,
      -0.091,
      0.084,
      0.039,
      0.033,
      0.18,
    );
    front(
      "middle back",
      "Rhomboids",
      fiber,
      0.048,
      0.438,
      -0.103,
      0.048,
      0.041,
      0.022,
      0.23,
    );
    front(
      "traps",
      "Lower trapezius",
      fascia,
      0.032,
      0.386,
      -0.102,
      0.026,
      0.071,
      0.02,
      -0.39,
    );
    front(
      "middle back",
      "Infraspinatus & teres minor",
      fiber,
      0.126,
      0.444,
      -0.077,
      0.049,
      0.046,
      0.037,
      0.38,
    );
    front(
      "shoulders",
      "Rotator cuff",
      tendon,
      0.161,
      0.49,
      -0.06,
      0.052,
      0.033,
      0.033,
      0.37,
    );
    front(
      "lats",
      "Teres major",
      tendon,
      0.13,
      0.406,
      -0.073,
      0.066,
      0.022,
      0.039,
      0.33,
    );
    front(
      "lats",
      "Latissimus dorsi",
      fascia,
      0.107,
      0.318,
      -0.062,
      0.053,
      0.137,
      0.049,
      -0.49,
    );
    front(
      "lower back",
      "Quadratus lumborum",
      fiber,
      0.092,
      0.206,
      -0.05,
      0.036,
      0.093,
      0.042,
      -0.24,
    );
    front(
      "lower back",
      "Erector spinae",
      fiber,
      0.044,
      0.242,
      -0.088,
      0.023,
      0.125,
      0.022,
      -0.13,
    );
    front(
      "lower back",
      "Multifidus",
      tendon,
      0.014,
      0.19,
      -0.098,
      0.012,
      0.093,
      0.014,
      -0.025,
    );
    // Pelvis. The shorts remain opaque even when a region is highlighted.
    patch(
      trunk,
      "glutes",
      "Gluteus maximus",
      shadow,
      s * 0.079,
      0,
      -0.053,
      0.09,
      0.102,
      0.086,
    );
    patch(
      trunk,
      "abductors",
      "Gluteus medius & minimus",
      tendon,
      s * 0.137,
      0.04,
      -0.02,
      0.047,
      0.062,
      0.07,
    );
    patch(
      trunk,
      "abductors",
      "Hip flexors",
      tendon,
      s * 0.114,
      0.026,
      0.064,
      0.039,
      0.073,
      0.035,
    ).rotation.z = -s * 0.42;
    // The leg's local origin is its lower joint; the arm starts at its upper joint.
    oval(thigh, shadow, 0, 0.225, 0, 0.078, 0.255, 0.081);
    patch(
      thigh,
      "quadriceps",
      "Vasti & rectus femoris",
      fascia,
      0,
      0.2,
      0.052,
      0.042,
      0.19,
      0.046,
    ).rotation.z = -s * 0.12;
    patch(
      thigh,
      "quadriceps",
      "Vasti & rectus femoris",
      fiber,
      s * 0.048,
      0.217,
      0.025,
      0.044,
      0.177,
      0.053,
    ).rotation.z = -s * 0.12;
    patch(
      thigh,
      "quadriceps",
      "Vasti & rectus femoris",
      fiber,
      -s * 0.039,
      0.118,
      0.037,
      0.032,
      0.101,
      0.038,
    ).rotation.z = -s * 0.14;
    patch(
      thigh,
      "adductors",
      "Hip adductors",
      tendon,
      -s * 0.062,
      0.263,
      0,
      0.031,
      0.147,
      0.064,
    ).rotation.z = s * 0.13;
    patch(
      thigh,
      "hamstrings",
      "Biceps femoris",
      fiber,
      s * 0.035,
      0.21,
      -0.054,
      0.043,
      0.18,
      0.039,
    ).rotation.z = s * 0.15;
    patch(
      thigh,
      "hamstrings",
      "Semitendinosus & semimembranosus",
      fascia,
      -s * 0.027,
      0.224,
      -0.057,
      0.04,
      0.18,
      0.037,
    ).rotation.z = -s * 0.095;
    oval(leg, tendon, 0, 0.417, 0.024, 0.049, 0.052, 0.038);
    oval(leg, shadow, 0, 0.212, 0, 0.044, 0.23, 0.045);
    patch(
      leg,
      "calves",
      "Tibialis anterior",
      fiber,
      s * 0.021,
      0.205,
      0.025,
      0.032,
      0.157,
      0.026,
    );
    patch(leg, "calves", "Soleus", tendon, 0, 0.188, -0.02, 0.05, 0.136, 0.043);
    for (const side of [-1, 1]) {
      patch(
        leg,
        "calves",
        "Gastrocnemius",
        side === s ? fascia : fiber,
        side * 0.026,
        0.272,
        -0.039,
        0.037,
        0.111,
        0.041,
      ).rotation.z = -side * 0.13;
    }
    oval(upper, shadow, 0, 0.14, 0, 0.051, 0.172, 0.056);
    patch(
      upper,
      "shoulders",
      "Anterior deltoid",
      fiber,
      0,
      0.025,
      0.04,
      0.066,
      0.096,
      0.044,
    );
    patch(
      upper,
      "shoulders",
      "Lateral deltoid",
      fascia,
      -s * 0.023,
      0.023,
      0,
      0.064,
      0.103,
      0.057,
    );
    patch(
      upper,
      "shoulders",
      "Posterior deltoid",
      fiber,
      0,
      0.026,
      -0.04,
      0.064,
      0.092,
      0.044,
    );
    patch(
      upper,
      "biceps",
      "Biceps brachii",
      fascia,
      0,
      0.152,
      0.034,
      0.047,
      0.115,
      0.045,
    );
    patch(
      upper,
      "biceps",
      "Brachialis",
      tendon,
      -s * 0.032,
      0.187,
      0.012,
      0.029,
      0.091,
      0.04,
    );
    patch(
      upper,
      "triceps",
      "Triceps long head",
      fiber,
      s * 0.018,
      0.148,
      -0.038,
      0.041,
      0.131,
      0.039,
    );
    patch(
      upper,
      "triceps",
      "Triceps lateral & medial heads",
      fascia,
      -s * 0.031,
      0.135,
      -0.035,
      0.034,
      0.104,
      0.035,
    );
    oval(forearm, tendon, 0, 0.151, 0, 0.037, 0.168, 0.041);
    patch(
      forearm,
      "forearms",
      "Wrist flexors",
      fiber,
      s * 0.01,
      0.114,
      0.025,
      0.038,
      0.137,
      0.03,
    ).rotation.z = -s * 0.08;
    patch(
      forearm,
      "forearms",
      "Wrist extensors",
      fascia,
      0,
      0.138,
      -0.023,
      0.044,
      0.131,
      0.028,
    );
    patch(
      forearm,
      "forearms",
      "Brachioradialis",
      fiber,
      -s * 0.028,
      0.086,
      0.009,
      0.03,
      0.121,
      0.04,
    ).rotation.z = -s * 0.13;
  }
  return { half, select };
}
