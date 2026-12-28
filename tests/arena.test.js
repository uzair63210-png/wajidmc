import test from "node:test";
import assert from "node:assert/strict";
import { matches } from "../server/matches.js";
import { transitions } from "../src/arena/phases.js";

function setup() {
  let time = 0,
    round;
  const score = {},
    blocks = new Set();
  const pair = (a, b) => [a, b].sort().join(",");
  const { command } = matches(
    {
      read: (id) => score[id] ?? 0,
      win: (id, n) => (score[id] = (score[id] ?? 0) + n),
      block: (a, b) => blocks.add(pair(a, b)),
      blocked: (a, b) => blocks.has(pair(a, b)),
    },
    () => time,
  );
  const send = (id, action = "poll", extra = {}) =>
    command(id, { tab: id, exercise: 0, round, action, ...extra });
  const advance = (ms) => {
    time += ms;
  };
  const start = () => {
    assert.equal(send("a", "queue").state, "waiting");
    round = send("b", "queue").round;
    assert.ok(round);
    assert.equal(send("a", "ready").state, "matched");
    assert.equal(send("b", "ready").state, "countdown");
    assert.equal(send("a", "phase", { pose: "ready" }).mine, 0);
    advance(5000);
  };
  const finish = () => {
    while (time < 35000) {
      advance(Math.min(5000, 35000 - time));
      send("a");
      send("b");
    }
  };
  return { send, advance, start, finish };
}

test("camera endpoints only count during live play and points settle once", () => {
  const { send, advance, start, finish } = setup();
  start();
  const phase = (pose) => {
    advance(200);
    return send("a", "phase", { pose, mine: 99, count: 99 });
  };
  assert.equal(phase("active").mine, 0);
  assert.equal(phase("ready").mine, 0);
  phase("active");
  phase("missing");
  assert.equal(phase("ready").mine, 0);
  phase("active");
  assert.equal(phase("ready").mine, 1);
  assert.equal(phase("ready").mine, 1);
  assert.equal(send("b").other, 1);
  finish();
  assert.equal(send("a").outcome, "won");
  assert.equal(send("a", "request").rematch, null);
  assert.equal(send("b", "request").rematch, "sent");
  assert.equal(send("b", "accept").state, "result");
  assert.equal(send("b").points, 0);
  const old = send("a");
  const next = send("a", "accept");
  assert.notEqual(next.round, old.round);
  assert.equal(next.mine, 0);
  assert.equal(next.ready, false);
  assert.equal(send("a", "ready", { round: old.round }).ready, false);
  assert.equal(send("a").points, 10);
});
test("draw allows either player to request a rematch and decline closes the offer", () => {
  const { start, finish, send } = setup();
  start();
  finish();
  assert.equal(send("a").outcome, "draw");
  assert.equal(send("a").points + send("b").points, 0);
  send("a", "request");
  assert.equal(send("b").rematch, "received");
  assert.equal(send("b", "decline").rematch, "declined");
  assert.equal(send("a", "request").rematch, "declined");
});
test("queues isolate movement, tab and chat, enforce blocks and expire disconnected players", () => {
  const { send, advance } = setup();
  send("a", "queue");
  assert.equal(send("a", "queue", { tab: "another" }).state, "busy");
  assert.equal(send("c", "queue", { exercise: 1 }).state, "waiting");
  const { round } = send("b", "queue");
  send("a", "chat", { round, text: "x".repeat(300) });
  send("a", "chat", { round, text: "too soon" });
  assert.deepEqual(send("b").chat, [{ mine: false, text: "x".repeat(180) }]);
  assert.equal(send("c").chat, undefined);
  send("b", "block");
  assert.equal(send("a").state, "left");
  send("a", "leave");
  send("a", "queue");
  assert.equal(send("b", "queue").state, "waiting");
  assert.equal(send("d", "queue").state, "matched");
  advance(8000);
  send("d");
  advance(5000);
  assert.equal(send("d").state, "left");
  assert.equal(send("d").points, 0);
});
test("camera discards pre-countdown frames and broken cycles", () => {
  const events = [];
  const detect = transitions(0, (p) => events.push(p));
  const pose = (bent) => {
    const points = [];
    for (const [index, x, y] of [
      [11, 40, 10],
      [23, bent ? 10 : 40, bent ? 60 : 40],
      [25, 40, 60],
      [27, 40, 90],
    ])
      points[index] = { x, y, visibility: 1, inside: true };
    return points;
  };
  let t = 0;
  function frames(points, live = true) {
    detect(points, t, live);
    detect(points, t + 100, live);
    t += 200;
  }
  frames(pose(false), false);
  assert.deepEqual(events, []);
  frames(pose(false));
  frames(pose(true));
  frames(pose(false));
  frames(pose(false));
  assert.deepEqual(events, ["ready", "active", "ready"]);
  t += 900;
  frames([]);
  assert.equal(events.at(-1), "missing");
});
test("a rival leaving after the buzzer preserves the final score without chat", () => {
  const { start, finish, send } = setup();
  start();
  finish();
  send("a", "leave");
  const state = send("b");
  assert.equal(state.departed, true);
  assert.equal(state.outcome, "draw");
  assert.equal(state.chat, undefined);
});
