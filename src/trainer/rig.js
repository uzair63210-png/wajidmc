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
  const stageRadius = id === "push" ? 1.19 : 0.79;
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
  oval(torso, black, 0, 0.25, 0, 0.149, 0.294, 0.107);
  oval(torso, rubber, 0, 0.431, -0.015, 0.209, 0.17, 0.114);
  oval(torso, black, 0, 0.574, 0, 0.073, 0.112, 0.071);
  oval(trunk, blue, 0, 0.01, 0, 0.168, 0.109, 0.108);
  rod(trunk, black, 0, 0.081, 0, 0.148, 0.045).scale.z = 0.106;
  box(trunk, cyan, 0, 0.084, 0.107, 0.064, 0.013, 0.009);
  const head = group(trunk, 0, 0.712, 0.018);
  oval(head, pearl, 0, 0.008, 0, 0.098, 0.128, 0.104);
  oval(head, ice, 0, -0.041, 0.033, 0.08, 0.078, 0.077);
  oval(head, black, 0, 0.003, 0.052, 0.097, 0.055, 0.068);
  oval(head, cyan, 0, 0.003, 0.105, 0.068, 0.009, 0.018);
  const hair = oval(head, black, 0, 0.042, -0.098, 0.071, 0.097, 0.056);
  const squat = id === "squat" || id === "chair";
  const curl = id === "curl" || id === "band";
  const push = id === "push";
  const shoulderWork = id === "jack" || id === "raise";
  if (id === "chair") {
    box(world, rubber, 0, 0.398, -0.421, 0.5, 0.038, 0.405);
    box(world, blue, 0, 0.709, -0.624, 0.5, 0.158, 0.034);
    for (const s of [-1, 1]) {
      box(world, ice, s * 0.221, 0.19, -0.247, 0.028, 0.38, 0.03);
      box(world, ice, s * 0.221, 0.394, -0.625, 0.028, 0.788, 0.03);
    }
  }
  function half(s) {
    oval(head, blue, s * 0.096, 0, 0, 0.016, 0.032, 0.027);
    oval(
      torso,
      push ? active : pearl,
      s * 0.095,
      0.465,
      0.078,
      0.108,
      0.091,
      0.066,
    ).rotation.z = s * 0.11;
    oval(torso, ice, s * 0.096, 0.534, -0.012, 0.118, 0.052, 0.072).rotation.z =
      -s * 0.29;
    for (let i = 0; i < 3; i++)
      oval(
        torso,
        ice,
        s * 0.047,
        0.338 - i * 0.078,
        0.089,
        0.049,
        0.048,
        0.033,
      );
    oval(
      trunk,
      squat ? active : blue,
      s * 0.081,
      0,
      -0.043,
      0.099,
      0.103,
      0.096,
    );
    const thigh = group(world),
      leg = group(world),
      foot = group(world);
    oval(thigh, ice, 0, 0.203, 0, 0.089, 0.25, 0.085);
    oval(thigh, squat ? active : pearl, 0, 0.217, 0.032, 0.08, 0.181, 0.068);
    rod(thigh, blue, 0, 0.38, 0, 0.101, 0.119);
    oval(leg, black, 0, 0, 0, 0.064, 0.064, 0.064);
    oval(leg, ice, 0, 0.208, 0, 0.055, 0.235, 0.058);
    oval(
      leg,
      id === "jack" || id === "calf" ? active : pearl,
      0,
      0.268,
      -0.034,
      0.058,
      0.121,
      0.049,
    );
    rod(leg, blue, 0, 0.071, 0, 0.047, 0.037);
    oval(foot, black, 0, -0.028, 0.054, 0.066, 0.056, 0.139);
    oval(foot, blue, 0, -0.014, 0, 0.064, 0.065, 0.08);
    oval(foot, ice, 0, -0.069, 0.059, 0.067, 0.02, 0.144);
    oval(foot, cyan, 0, -0.027, 0.167, 0.045, 0.009, 0.023);
    const upper = group(world),
      forearm = group(world),
      hand = group(world);
    oval(upper, rubber, 0, 0.14, 0, 0.058, 0.177, 0.058);
    oval(
      upper,
      shoulderWork ? active : pearl,
      0,
      0.018,
      0,
      0.087,
      0.099,
      0.087,
    );
    oval(upper, curl ? active : ice, 0, 0.153, 0.035, 0.05, 0.11, 0.048);
    oval(upper, push ? active : ice, 0, 0.145, -0.033, 0.057, 0.128, 0.043);
    oval(forearm, black, 0, 0, 0, 0.047, 0.047, 0.047);
    oval(forearm, pearl, 0, 0.139, 0, 0.054, 0.163, 0.053);
    rod(forearm, blue, 0, 0.259, 0, 0.043, 0.047);
    oval(hand, black, 0, 0, 0, 0.049, 0.057, 0.051);
    if (push) oval(hand, rubber, 0, -0.036, 0.039, 0.049, 0.03, 0.083);
    if (id === "curl" || id === "raise") {
      const weight = group(hand);
      weight.rotation.z = Math.PI / 2;
      if (id === "raise") weight.rotation.y = Math.PI / 2;
      rod(weight, ice, 0, 0, 0, 0.015, 0.244);
      for (const d of [-1, 1]) {
        rod(weight, black, 0, 0.106 * d, 0, 0.079, 0.06);
        rod(weight, blue, 0, 0.139 * d, 0, 0.063, 0.011);
        rod(weight, cyan, 0, 0.146 * d, 0, 0.023, 0.005);
      }
    }
    const band = id === "band" ? rod(world, cyan, 0, 0, 0, 0.008, 1) : null;
    return function pose(t, body, female) {
      const { stance, ankle, knee, hip, footAngle } = body;
      const hipX = s * (female ? 0.114 : 0.102);
      const a = ankle.clone().setX(s * stance);
      const k = knee.clone().setX(0.5 * (hipX + s * stance));
      const h = hip.clone().setX(hipX);
      foot.position.copy(a);
      foot.rotation.x = footAngle;
      connect(leg, a, k);
      connect(thigh, k, h);
      const shoulder = v(s * (female ? 0.19 : 0.225), 0.54, 0)
        .applyQuaternion(trunk.quaternion)
        .add(hip);
      const { elbow, wrist } = arms(id, t, s, shoulder);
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
    { rotation = 0, female = false, zoom = 1, warning = false } = {},
  ) {
    const pose = posture(id, t);
    const center = push ? 0.433 : id === "jack" ? 1.08 : 0.944;
    const aspect = canvas.width / canvas.height;
    const span =
      Math.max(
        push ? 0.79 : id === "jack" ? 1.24 : 1.066,
        (push || shoulderWork ? 1.17 : 0.77) / aspect,
      ) / zoom;
    camera.left = -span * aspect;
    camera.right = span * aspect;
    camera.top = span;
    camera.bottom = -span;
    camera.updateProjectionMatrix();
    camera.position.set(0, center + (push ? 0.93 : 0.43), 5);
    camera.lookAt(0, center, 0);
    world.rotation.y = views[id] + rotation;
    active.color.setHex(warning ? 0xff1739 : 0xff702c);
    active.emissive.copy(active.color);
    trunk.position.copy(pose.hip);
    trunk.rotation.x = pose.pitch;
    head.rotation.x = push ? -0.15 : -pose.pitch * 0.65;
    torso.scale.x = female ? 0.84 : 1;
    hair.visible = female;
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
