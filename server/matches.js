import { randomInt, randomUUID } from "node:crypto";

const SECOND = 1000;
export const reward = 10;
// One process owns the queues and round clocks. Only points outlive a session.
export function matches(scores, now = Date.now) {
  const players = new Map(),
    rooms = new Set();
  function depart(p) {
    players.delete(p.id);
    const r = p.room;
    if (!r) return;
    rooms.delete(r);
    const peer = r.pair.find((x) => x !== p);
    // Keep the final score visible if a rival closes the page immediately.
    // Remove chat and rematch rights as soon as the pair separates.
    if (r.result)
      peer.final = {
        state: "result",
        round: r.round,
        exercise: peer.exercise,
        departed: true,
        mine: peer.count,
        other: p.count,
        outcome: !r.winner ? "draw" : r.winner === peer ? "won" : "lost",
      };
    peer.room = null;
    peer.state = "left";
  }
  function reset(r) {
    r.round = randomUUID();
    r.start = null;
    r.until = now() + 120 * SECOND;
    r.result = false;
    r.request = null;
    r.declined = false;
    for (const p of r.pair)
      Object.assign(p, { ready: false, count: 0, phase: null, changed: 0 });
  }
  function sweep() {
    const time = now();
    for (const p of players.values()) if (time - p.last > 12000) depart(p);
    for (const r of rooms) {
      if (time >= r.until) {
        depart(r.pair[0]);
        continue;
      }
      if (!r.result && r.start && time >= r.start + 30000) {
        const [a, b] = r.pair;
        r.result = true;
        r.until = time + 120000;
        r.winner = a.count === b.count ? null : a.count > b.count ? a : b;
        if (r.winner) scores.win(r.winner.id, reward);
      }
    }
  }
  function queue(id, tab, exercise) {
    const p = {
      id,
      tab,
      exercise,
      state: "waiting",
      last: now(),
      chatAt: -Infinity,
    };
    const pool = [...players.values()].filter(
      (x) =>
        x.state === "waiting" &&
        x.exercise === exercise &&
        !scores.blocked(id, x.id),
    );
    players.set(id, p);
    if (!pool.length) return p;
    const peer = pool[randomInt(pool.length)];
    const r = { pair: [peer, p], chat: [] };
    p.room = peer.room = r;
    p.state = peer.state = "paired";
    rooms.add(r);
    reset(r);
    return p;
  }
  function command(id, input) {
    sweep();
    const { tab, action, exercise, round, pose } = input;
    const time = now();
    const base = () => ({ points: scores.read(id), reward });
    let p = players.get(id);
    if (action === "hello") return { ...base(), state: "idle" };
    if (p && p.tab !== tab) return { ...base(), state: "busy" };
    if (action === "leave" || action === "block") {
      if (p) {
        if (action === "block" && p.room)
          scores.block(id, p.room.pair.find((x) => x !== p).id);
        depart(p);
      }
      return { ...base(), state: "idle" };
    }
    if (!p && action === "queue" && [0, 1, 2].includes(exercise))
      p = queue(id, tab, exercise);
    if (!p) return { ...base(), state: "expired" };
    p.last = time;
    const r = p.room;
    if (!r) return { ...base(), state: p.state, ...p.final };
    const peer = r.pair.find((x) => x !== p);
    if (round === r.round) {
      if (
        action === "chat" &&
        typeof input.text === "string" &&
        time - p.chatAt >= 800
      ) {
        const text = input.text.trim().slice(0, 180);
        if (text) {
          p.chatAt = time;
          r.chat.push({ author: id, text });
          if (r.chat.length > 30) r.chat.shift();
        }
      }
      if (r.result && !r.declined) {
        if (action === "request" && !r.request && r.winner !== p) r.request = p;
        if (r.request === peer) {
          if (action === "accept") reset(r);
          if (action === "decline") {
            r.declined = true;
            r.request = null;
          }
        }
      } else if (!r.result) {
        if (action === "ready" && !r.start) {
          p.ready = true;
          if (peer.ready) {
            r.start = time + 5000;
            r.until = r.start + 45000;
          }
        }
        // Only stable transitions are sent. Never accept a client-provided
        // rep total, score, winner, clock or reward.
        if (action === "phase" && r.start && time >= r.start) {
          if (pose === "missing" || time - p.changed > 10000) p.phase = null;
          if (
            (pose === "ready" || pose === "active") &&
            pose !== p.phase &&
            (!p.phase || time - p.changed >= 120)
          ) {
            if (pose === "ready") {
              if (p.phase === "active") p.count++;
              p.phase = pose;
              p.changed = time;
            } else if (p.phase === "ready") {
              p.phase = pose;
              p.changed = time;
            }
          }
        }
      }
    }
    return {
      ...base(),
      round: r.round,
      exercise: p.exercise,
      ready: p.ready,
      otherReady: peer.ready,
      state: r.result
        ? "result"
        : !r.start
          ? "matched"
          : time < r.start
            ? "countdown"
            : "live",
      remaining: r.start
        ? Math.max(0, r.start + (time < r.start ? 0 : 30000) - time)
        : 0,
      mine: p.count,
      other: peer.count,
      outcome: r.result
        ? !r.winner
          ? "draw"
          : r.winner === p
            ? "won"
            : "lost"
        : null,
      rematch: r.declined
        ? "declined"
        : !r.request
          ? null
          : r.request === p
            ? "sent"
            : "received",
      chat: r.chat.map((x) => ({ mine: x.author === id, text: x.text })),
    };
  }
  return { command, sweep };
}
