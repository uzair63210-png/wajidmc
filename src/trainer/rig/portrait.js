import { SphereGeometry } from "three";

// The jaw tapers independently of the cranium. The facial controls below
// operate in metres in this local frame, independent of the body pose.
export function portrait(head, id, { assets, group, color, mesh, oval, skin }) {
  const close = id.startsWith("face-");
  const hair = color(0x281e2b),
    locks = color(0x412c34),
    lip = color(0xb55449),
    shade = color(0x783532),
    eye = color(0xfff5e8),
    iris = color(0x416271),
    pupil = color(0x171721),
    glint = color(0xffffff, 0.5),
    warm = color(0xcf8067);
  const geometry = new SphereGeometry(1, close ? 64 : 24, close ? 56 : 24);
  assets.push(geometry);
  const vertices = geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i),
      z = vertices.getZ(i);
    const jaw = Math.max(0, -y - 0.12);
    const hollow = Math.exp(-((Math.abs(x) - 0.36) ** 2 + y * y * 2) / 0.06);
    const chin = Math.exp(-((y + 0.85) ** 2) / 0.08);
    vertices.setXYZ(
      i,
      x * (1 - 0.27 * jaw),
      y,
      z +
        0.14 * jaw +
        0.32 * chin +
        Math.max(0, z) * (0.18 * x * x - 0.05 * hollow),
    );
  }
  geometry.computeVertexNormals();
  mesh(head, geometry, skin, 0, 0.005, 0, 0.089, 0.125, 0.098);
  oval(head, hair, 0, 0.059, -0.022, 0.095, 0.084, 0.094);
  oval(head, hair, 0, 0.025, -0.046, 0.084, 0.096, 0.066);
  const bun = oval(head, hair, 0, 0.093, -0.105, 0.057, 0.06, 0.056);
  for (let i = -4; i <= 4; i++) {
    const lock = oval(
      head,
      i % 2 ? locks : hair,
      0.018 * i,
      0.098 - 0.002 * i * i,
      0.036 - 0.0018 * i * i,
      0.027,
      0.047,
      0.05,
    );
    lock.rotation.z = -0.56 + 0.065 * i;
    lock.rotation.x = 0.22;
  }
  // Smoothly inflate the existing cheek surface, leaving lips and lids anchored.
  const cheeks = [];
  if (close) {
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i),
        y = vertices.getY(i),
        z = vertices.getZ(i);
      const weight =
        Math.exp(
          -((Math.abs(x) - 0.59) ** 2 / 0.073 + (y + 0.37) ** 2 / 0.045),
        ) * Math.max(0, z);
      if (weight > 0.001) cheeks.push({ i, x, y, z, weight });
    }
  }
  const eyes = [],
    brows = [];
  for (const s of [-1, 1]) {
    oval(head, hair, s * 0.082, 0.039, -0.009, 0.012, 0.047, 0.046);
    oval(head, skin, s * 0.087, -0.012, 0, 0.014, 0.026, 0.016);
    oval(head, warm, s * 0.094, -0.012, 0.007, 0.007, 0.017, 0.011);
    if (!close) continue;
    const socket = group(head, s * 0.032, 0.002, 0.091);
    socket.rotation.y = s * 0.3;
    const lid = group(socket);
    eyes.push(lid);
    oval(lid, eye, 0, 0, 0, 0.018, 0.008, 0.005);
    oval(lid, iris, 0, 0, 0.004, 0.0068, 0.007, 0.0016);
    oval(lid, pupil, 0, 0, 0.005, 0.0033, 0.004, 0.0013);
    oval(lid, glint, -0.002, 0.002, 0.0062, 0.0014, 0.0014, 0.001);
    oval(socket, hair, 0, 0.0002, 0.003, 0.018, 0.00095, 0.0014);
    const eyelash = oval(socket, hair, 0, 0.006, 0.003, 0.018, 0.0012, 0.0013);
    eyes[eyes.length - 1] = { lid, eyelash };
    const brow = group(head, s * 0.033, 0.023, 0.094);
    brow.rotation.y = s * 0.29;
    oval(brow, hair, -s * 0.003, 0, 0, 0.018, 0.0034, 0.002).rotation.z =
      0.14 * s;
    oval(
      brow,
      hair,
      s * 0.014,
      -0.0004,
      -0.002,
      0.011,
      0.0021,
      0.002,
    ).rotation.z = -0.36 * s;
    brows.push(brow);
  }
  // Nose, tip and nostrils.
  oval(head, skin, 0, -0.009, 0.094, 0.009, 0.025, 0.011).rotation.x = -0.4;
  oval(head, skin, 0, -0.027, 0.104, 0.01, 0.008, 0.009);
  for (const s of [-1, 1]) {
    oval(head, skin, 0.008 * s, -0.03, 0.1, 0.006, 0.005, 0.006);
    if (close)
      oval(head, shade, 0.0065 * s, -0.0325, 0.105, 0.003, 0.0013, 0.0019);
  }
  // A curved lip line lifts at the corners, without moving the jaw.
  const mouth = [];
  if (close) {
    for (let i = -12; i <= 12; i++) {
      const r = i / 12;
      const segment = group(head);
      oval(
        segment,
        lip,
        0,
        0.001,
        0.0002,
        0.0034,
        0.0043 * (1 - 0.65 * r * r),
        0.002,
      );
      oval(segment, shade, 0, 0.0013, 0.002, 0.0033, 0.00085, 0.001);
      mouth.push({ r, segment });
    }
  } else {
    oval(head, shade, 0, -0.052, 0.095, 0.02, 0.0018, 0.003);
    for (const s of [-1, 1]) {
      oval(head, pupil, 0.033 * s, 0.002, 0.091, 0.012, 0.004, 0.004);
      oval(head, hair, 0.034 * s, 0.019, 0.094, 0.02, 0.003, 0.003).rotation.z =
        s * 0.13;
    }
  }
  return (t, female) => {
    bun.visible = female;
    head.scale.set(female ? 0.935 : 1, female ? 0.97 : 1, 1);
    if (!close) return;
    const smile = id === "face-smile" ? t : 0,
      air = id === "face-cheek" ? t : 0;
    for (const { lid, eyelash } of eyes) {
      lid.scale.y =
        id === "face-blink" ? Math.max(0.008, 1 - t) : 1 - smile * 0.2;
      eyelash.position.y = 0.006 * lid.scale.y;
    }
    for (const brow of brows)
      brow.position.y = 0.023 + (id === "face-brow" ? 0.012 * t : 0);
    if (id === "face-cheek" || id === "face-smile") {
      for (const { i, x, y, z, weight } of cheeks) {
        vertices.setXYZ(
          i,
          x * (1 + 0.33 * air * weight),
          y + 0.06 * smile * weight,
          z + weight * (0.2 * air + 0.048 * smile),
        );
      }
      vertices.needsUpdate = true;
      geometry.computeVertexNormals();
    }
    for (const { r, segment } of mouth) {
      segment.position.set(
        r * (0.023 + 0.009 * smile - 0.009 * air),
        -0.055 + (0.002 + 0.011 * smile) * r * r,
        0.096 + 0.005 * air - (0.004 + 0.002 * smile) * r * r,
      );
    }
  };
}
