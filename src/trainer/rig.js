import {
  practiceArms,
  practiceBody,
  floor,
  seat,
  cameraAngles,
  highlights,
} from "./rig/practice.js";
import { anatomy } from "./rig/muscles.js";
import { portrait } from "./rig/portrait.js";
import {
  AmbientLight,
  BoxGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshStandardMaterial,
  OrthographicCamera,
  RingGeometry,
  Scene,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from "three";
import { arms, posture, UP } from "./rig/pose.js";

const v = (...xyz) => new Vector3(...xyz);
const views = {
  ...cameraAngles,
  squat: 1.04,
  chair: 1.15,
  push: 1.28,
  jack: 0.12,
  calf: 2.34,
  curl: 0.73,
  band: 0.52,
  raise: 0.18,
};

// Build once per viewer. The poses update existing joints, so animation
// never needs to allocate geometries, compile materials or rebuild the scene.
export function createRig(canvas, id) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.01, 20);
  const assets = [];
  function group(parent, ...position) {
    const g = new Group();
    if (position.length) g.position.set(...position);
    parent.add(g);
    return g;
  }
  function color(hex, glow = 0) {
    const material = new MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: glow,
      roughness: 0.48,
      metalness: 0.14,
    });
    assets.push(material);
    return material;
  }
  const pearl = color(0xd9eaff),
    ice = color(0x8eaacb),
    black = color(0x101d39),
    blue = color(0x2557d8),
    cyan = color(0x43e6ff, 1),
    rubber = color(0x293c5a),
    active = color(0xff702c, 0.23);
  const sphere = new SphereGeometry(1, 20, 14);
  const cylinder = new CylinderGeometry(1, 1, 1, 20);
  const cube = new BoxGeometry(1, 1, 1);
  assets.push(sphere, cylinder, cube);
  function mesh(parent, geometry, mat, x, y, z, w, h, d) {
    const m = new Mesh(geometry, mat);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    parent.add(m);
    return m;
  }
  const oval = (g, ...args) => mesh(g, sphere, ...args);
  const box = (g, ...args) => mesh(g, cube, ...args);
  const rod = (g, mat, x, y, z, r, h) =>
    mesh(g, cylinder, mat, x, y, z, r, h, r);
  function light(x, y, z, hex, intensity) {
    const l = new DirectionalLight(hex, intensity);
    l.position.set(x, y, z);
    scene.add(l);
  }
  scene.add(new AmbientLight(0xc2d8ff, 1.15));
  light(3, 5, 4, 0xfff5ed, 2.45);
  light(-3, 2, -3, 0x62d6ff, 3.5);
  const world = group(scene);
  const low = floor.includes(id),
    seated = seat.includes(id);
  const stageRadius = low || seated ? 1.19 : 0.79;
  rod(world, black, 0, -0.03, 0, stageRadius, 0.052);
  for (const [radius, mat] of [
    [stageRadius - 0.02, blue],
    [stageRadius - 0.068, ice],
    [stageRadius * 0.6, rubber],
  ]) {
    const ring = new RingGeometry(radius - 0.009, radius, 96);
    assets.push(ring);
    mesh(world, ring, mat, 0, -0.003, 0, 1, 1, 1).rotation.x = -Math.PI / 2;
  }
  for (let i = 0; i < 24; i++) {
    const tick = group(world);
    tick.rotation.y = (i * Math.PI) / 12;
    box(
      tick,
      i % 6 ? rubber : cyan,
      0,
      0,
      stageRadius - 0.116,
      0.012,
      0.003,
      0.045,
    );
  }
  const trunk = group(world);
  const torso = group(trunk);
  const skin = color(0xe1a17f);
  const atlas = anatomy({ oval, color, active, torso, trunk, skin });
  oval(trunk, blue, 0, 0.01, 0, 0.168, 0.109, 0.108);
  rod(trunk, black, 0, 0.081, 0, 0.148, 0.045).scale.z = 0.106;
  box(trunk, cyan, 0, 0.084, 0.107, 0.064, 0.013, 0.009);
  const head = group(trunk, 0, 0.712, 0.018);
  const animateFace = portrait(head, id, {
    assets,
    group,
    color,
    mesh,
    oval,
    skin,
  });
  const close = id.startsWith("face-");
  const push = id === "push";
  const shoulderWork = id === "jack" || id === "raise";
  const emphasis = {
    ...highlights,
    push: ["chest", "triceps"],
    squat: ["quadriceps", "glutes"],
    chair: ["quadriceps", "glutes"],
    jack: ["calves", "shoulders"],
    raise: ["shoulders"],
    curl: ["biceps"],
    band: ["biceps"],
    calf: ["calves"],
  };
  if (id === "chair") {
    box(world, rubber, 0, 0.398, -0.421, 0.5, 0.038, 0.405);
    box(world, blue, 0, 0.709, -0.624, 0.5, 0.158, 0.034);
    for (const s of [-1, 1]) {
      box(world, ice, s * 0.221, 0.19, -0.247, 0.028, 0.38, 0.03);
      box(world, ice, s * 0.221, 0.394, -0.625, 0.028, 0.788, 0.03);
    }
  }
  if (seated) {
    box(world, blue, 0, 0.392, -0.255, 0.465, 0.046, 0.48);
    box(world, rubber, 0, 0.19, -0.255, 0.148, 0.38, 0.15);
    box(world, ice, 0, 0.02, -0.255, 0.55, 0.04, 0.34);
    if (id === "seated")
      box(world, rubber, 0, 0.326, 0.616, 0.45, 0.318, 0.06).rotation.x = -0.29;
  }
  if (id === "wall") box(world, rubber, 0, 0.65, -0.476, 0.75, 1.3, 0.035);
  if (low) box(world, rubber, 0, 0.004, 0, 0.696, 0.008, 2.08);
  const bar = ["lat", "straight", "upright", "hinge", "seated"].includes(id)
    ? group(world)
    : null;
  let cable, anchor;
  if (bar) {
    const width = id === "lat" ? 1.12 : id === "hinge" ? 0.996 : 0.77;
    rod(bar, ice, 0, 0, 0, 0.017, width).rotation.z = Math.PI / 2;
    for (const side of [-1, 1]) {
      rod(
        bar,
        blue,
        side * (width / 2 - 0.055),
        0,
        0,
        0.026,
        0.097,
      ).rotation.z = Math.PI / 2;
      if (id === "hinge")
        rod(bar, black, side * 0.423, 0, 0, 0.154, 0.07).rotation.z =
          Math.PI / 2;
    }
    if (id !== "hinge" && id !== "upright") {
      cable = rod(world, cyan, 0, 0, 0, 0.006, 1);
      anchor =
        id === "lat"
          ? v(0, 2.34, -0.013)
          : id === "straight"
            ? v(0, 2.37, 0.94)
            : v(0, 0.837, 1.12);
    }
  }
  function half(s) {
    const thigh = group(world),
      leg = group(world),
      foot = group(world);
    rod(thigh, blue, 0, 0.38, 0, 0.101, 0.119);
    oval(leg, black, 0, 0, 0, 0.064, 0.064, 0.064);
    rod(leg, blue, 0, 0.071, 0, 0.047, 0.037);
    oval(foot, black, 0, -0.028, 0.054, 0.066, 0.056, 0.139);
    oval(foot, blue, 0, -0.014, 0, 0.064, 0.065, 0.08);
    oval(foot, ice, 0, -0.069, 0.059, 0.067, 0.02, 0.144);
    oval(foot, cyan, 0, -0.027, 0.167, 0.045, 0.009, 0.023);
    const upper = group(world),
      forearm = group(world),
      hand = group(world);
    atlas.half(s, { thigh, leg, upper, forearm });
    rod(forearm, blue, 0, 0.259, 0, 0.043, 0.047);
    oval(hand, skin, 0, 0, 0, 0.049, 0.057, 0.051);
    if (push) oval(hand, rubber, 0, -0.036, 0.039, 0.049, 0.03, 0.083);
    if (
      [
        "curl",
        "raise",
        "row",
        "floorpress",
        "overhead",
        "kickback",
        "press",
      ].includes(id)
    ) {
      const weight = group(hand);
      weight.rotation.z = Math.PI / 2;
      if (["row", "raise", "overhead", "kickback"].includes(id))
        weight.rotation.y = Math.PI / 2;
      rod(weight, ice, 0, 0, 0, 0.015, 0.244);
      for (const d of [-1, 1]) {
        rod(weight, black, 0, 0.106 * d, 0, 0.079, 0.06);
        rod(weight, blue, 0, 0.139 * d, 0, 0.063, 0.011);
        rod(weight, cyan, 0, 0.146 * d, 0, 0.023, 0.005);
      }
    }
    const band = id === "band" ? rod(world, cyan, 0, 0, 0, 0.008, 1) : null;
    return function pose(t, body, female) {
      const { stance, hip } = body;
      const { ankle, knee, footAngle, arc = 0 } = body.legFor?.(s) ?? body;
      const hipX = s * (female ? 0.114 : 0.102);
      const a = ankle.clone().setX(s * stance + ankle.x);
      const k = knee.clone().setX(0.5 * (hipX + s * stance) + knee.x);
      const h = hip.clone().setX(hipX);
      foot.position.copy(a);
      foot.rotation.x = footAngle;
      foot.rotation.z = arc;
      connect(leg, a, k);
      connect(thigh, k, h);
      const shoulder = v(s * (female ? 0.19 : 0.225), 0.54, 0)
        .applyQuaternion(trunk.quaternion)
        .add(hip);
      const { elbow, wrist } =
        practiceArms(id, t, s, shoulder) ?? arms(id, t, s, shoulder);
      if (s === 1 && bar) {
        const midpoint = wrist.clone().setX(0);
        bar.position.copy(midpoint);
        if (cable) {
          cable.position.lerpVectors(midpoint, anchor, 0.5);
          cable.scale.y = midpoint.distanceTo(anchor);
          cable.quaternion.setFromUnitVectors(
            UP,
            midpoint.sub(anchor).normalize(),
          );
        }
      }
      connect(upper, shoulder, elbow);
      connect(forearm, elbow, wrist);
      hand.position.copy(wrist);
      if (band) {
        const anchor = v(s * stance, 0.007, 0.16);
        band.position.lerpVectors(anchor, wrist, 0.5);
        band.scale.y = anchor.distanceTo(wrist);
        band.quaternion.setFromUnitVectors(
          UP,
          wrist.clone().sub(anchor).normalize(),
        );
      }
    };
  }
  function connect(g, a, b) {
    g.position.copy(a);
    g.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
  }
  const halves = [half(-1), half(1)];
  function draw(
    t,
    {
      rotation = 0,
      female = false,
      zoom = 1,
      warning = false,
      muscles = [],
    } = {},
  ) {
    const pose = practiceBody(id, t) ?? posture(id, t);
    const tall = ["press", "overhead", "jack"].includes(id);
    const center = close
      ? 1.672
      : low
        ? id === "legraise"
          ? 0.49
          : 0.433
        : tall
          ? 1.08
          : seated || id === "wall"
            ? 0.72
            : 0.944;
    const aspect = canvas.width / canvas.height;
    const span = close
      ? 0.172 / zoom
      : Math.max(
          low
            ? 0.7
            : tall
              ? 1.24
              : seated || id === "wall"
                ? id === "lat"
                  ? 0.966
                  : 0.88
                : 1.066,
          (low || shoulderWork || id === "tee" || id === "straight"
            ? 1.19
            : 0.86) / aspect,
        ) / zoom;
    camera.left = -span * aspect;
    camera.right = span * aspect;
    camera.top = span;
    camera.bottom = -span;
    camera.updateProjectionMatrix();
    camera.position.set(0, center + (close ? 0 : low ? 0.93 : 0.43), 5);
    camera.lookAt(0, center, 0);
    world.rotation.y = (views[id] ?? 0) + rotation;
    active.color.setHex(warning ? 0xff1739 : 0xff702c);
    active.emissive.copy(active.color);
    trunk.position.copy(pose.hip);
    trunk.rotation.x = pose.pitch;
    trunk.rotation.z = pose.roll ?? 0;
    head.rotation.x = low
      ? id === "crunch"
        ? 0.18 * t
        : 0
      : -pose.pitch * 0.4;
    torso.scale.x = female ? 0.84 : 1;
    animateFace(t, female);
    atlas.select(emphasis[id] ?? muscles);
    for (const side of halves) side(t, pose, female);
    renderer.render(scene, camera);
  }
  return {
    draw,
    dispose() {
      assets.forEach((asset) => asset.dispose());
      renderer.dispose();
    },
  };
}
