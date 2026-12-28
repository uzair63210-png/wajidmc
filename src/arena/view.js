import { camera } from "../practice/camera.js";
import { exercises } from "../progress.js";
import { transitions } from "./phases.js";
import "./style.css";

export function arena(root, avoid) {
  if (!window.isSecureContext) {
    root.innerHTML =
      "<article><h2>Combat needs camera access</h2><p>Open Ascend over HTTPS or localhost to play.</p></article>";
    return;
  }
  const tab = crypto.randomUUID();
  root.innerHTML = `<section class="arena">
 <div class="line"><h2>Combat</h2><strong class="wallet">— points</strong></div>
 <div class="duel-grid"><article class="duel">
 <div class="eyebrow">1 ON 1 &nbsp; / &nbsp; 30 SECONDS</div>
 <h3 role="status">Connecting…</h3>
 <p class="notice"></p>
 <div class="choose" hidden><label>Choose your exercise<select>${exercises.map((e, i) => '<option value="' + i + '" ' + (avoid.includes(["squat", "push", "jack"][i]) ? "disabled" : "") + ">" + e.name + "</option>").join("")}</select></label><p class="technique"></p></div>
 <div class="scoreboard" hidden><div>You<b>0</b></div><strong role="timer">30</strong><div>Rival<b>0</b></div></div>
 <div class="duel-camera" hidden><video muted playsinline></video><canvas></canvas></div>
 <p class="feedback"></p>
 <div class="duel-actions"></div>
 <button class="exit link" hidden>Leave match</button>
 </article>
 <article class="rules"><div class="eyebrow">HOW TO PLAY</div>
 <h3>Most reps wins</h3>
 <p>Match with a random player doing the same exercise. Turn on your camera when you're ready. The countdown starts once both cameras are ready.</p>
 <p>Complete each movement and return to the starting position. Keep a comfortable pace and stop if you feel pain. Tracking can miss reps.</p>
 <p>Win 10 combat points. A draw gives no points. The loser can request a rematch. Both can ask after a draw.</p>
 <small>Your video stays on this device. Only movement phases and chat are shared with the server. Points are linked to this browser.</small></article>
 <article class="duel-chat" hidden><div class="line"><h2>Match chat</h2><button class="link mute">Mute</button></div>
 <p>Only your rival sees these messages. Keep personal details private.</p>
 <div role="log" aria-label="Match messages"></div>
 <form><input aria-label="Message" placeholder="Say good luck…" required maxlength="180" autocomplete="off"><button>Send</button></form>
 <button class="link block">Block & leave</button></article>
 </div></section>`;
  const q = (s) => root.querySelector(s);
  const select = q("select"),
    actions = q(".duel-actions"),
    exit = q(".exit"),
    notice = q(".notice"),
    log = q("[role=log]"),
    input = q("form input");
  let state = { state: "connecting" },
    controller,
    closed = false,
    muted = false,
    lastChat,
    viewKey,
    loading = false;
  let serial = Promise.resolve(),
    polling = false,
    deadline = 0;
  const label = () =>
    (select.selectedIndex >= 0 ? exercises[Number(select.value)].cue : null) ??
    "No allowed exercises. Review your plan restrictions.";
  select.onchange = () => (q(".technique").textContent = label());
  select.onchange();
  function stop() {
    controller?.abort();
    controller = null;
    loading = false;
    q(".duel-camera").hidden = true;
    q(".feedback").textContent = "";
  }
  function transmit(action, extra = {}) {
    return fetch("/api/arena", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tab, action, round: state.round, ...extra }),
      keepalive: action === "leave",
      signal: AbortSignal.timeout(6000),
    });
  }
  // Serialize camera transitions with chat and polls so slow responses cannot
  // rewind a score, revive a left room, or reorder a rep.
  function send(action, extra = {}) {
    const round = state.round;
    serial = serial
      .then(async () => {
        if (
          closed ||
          (round !== state.round &&
            ["phase", "chat", "ready", "request", "accept", "decline"].includes(
              action,
            ))
        )
          return;
        if (state.state === "offline" && action !== "hello") return;
        const sent = performance.now();
        const response = await transmit(action, extra);
        if (!response.ok) throw Error();
        const next = await response.json();
        if (closed) return;
        if (!next.state) throw Error();
        state = next;
        // Approximate the server timestamp at the midpoint of the round trip.
        deadline = (sent + performance.now()) / 2 + (state.remaining ?? 0);
        paint();
      })
      .catch(() => {
        if (closed) return;
        stop();
        state = { state: "offline" };
        paint();
      });
    return serial;
  }
  function button(text, handler) {
    const b = document.createElement("button");
    b.className = "primary";
    b.textContent = text;
    b.onclick = () => {
      b.disabled = true;
      handler();
    };
    actions.append(b);
    return b;
  }
  async function ready() {
    if (controller) return;
    controller = new AbortController();
    const { signal } = controller;
    loading = true;
    q(".feedback").textContent = "Starting the camera and local tracker…";
    q(".duel-camera").hidden = false;
    const check = transitions(state.exercise, (pose) =>
      send("phase", { pose }),
    );
    function failed() {
      if (signal.aborted) return;
      stop();
      if (state.ready || state.state !== "matched") send("leave");
      else {
        viewKey = null;
        paint();
        q(".feedback").textContent =
          "Camera unavailable. Allow camera access on HTTPS or localhost and try again.";
      }
    }
    try {
      await camera(
        q("video"),
        q("canvas"),
        signal,
        (points, time) => {
          const live = state.state === "live" && performance.now() < deadline;
          q(".feedback").textContent = check(points, time, live);
        },
        failed,
      );
      if (signal.aborted) return;
      await send("ready");
      loading = false;
    } catch {
      failed();
    }
  }
  function chat() {
    const messages = (state.chat ?? []).filter((m) => m.mine || !muted);
    const key = JSON.stringify(messages);
    if (key === lastChat) return;
    lastChat = key;
    log.replaceChildren();
    for (const m of messages) {
      const bubble = document.createElement("p");
      bubble.className = m.mine ? "mine" : "rival";
      bubble.textContent = (m.mine ? "You · " : "Rival · ") + m.text;
      log.append(bubble);
    }
    log.scrollTop = log.scrollHeight;
  }
  function clock() {
    if (["live", "countdown"].includes(state.state))
      q("[role=timer]").textContent = Math.max(
        0,
        Math.ceil((deadline - performance.now()) / 1000),
      );
  }
  function paint() {
    const { state: stage, outcome, rematch, round } = state;
    if (state.points != null)
      q(".wallet").textContent = state.points + " points";
    const paired = Boolean(round);
    const scores = q(".scoreboard").querySelectorAll("b");
    scores[0].textContent = state.mine ?? 0;
    scores[1].textContent = state.other ?? 0;
    chat();
    clock();
    const key = [
      stage,
      round,
      state.ready,
      state.otherReady,
      rematch,
      state.departed,
    ].join("/");
    if (key === viewKey && stage !== "offline") return;
    viewKey = key;
    if (!paired || stage === "result") stop();
    q(".choose").hidden = stage !== "idle";
    q(".rules").hidden = paired;
    q(".duel-chat").hidden = !paired;
    q(".scoreboard").hidden = !paired;
    exit.hidden = !paired && stage !== "waiting";
    exit.textContent = stage === "waiting" ? "Cancel search" : "Leave match";
    actions.replaceChildren();
    const heading = q("[role=status]");
    notice.textContent = "";
    if (!paired) {
      muted = false;
      q(".mute").textContent = "Mute";
      input.value = "";
      if (stage === "idle") {
        heading.textContent = "Find your rival";
        notice.textContent = "Camera required · No video sharing";
        button("Find random opponent", () =>
          send("queue", { exercise: Number(select.value) }),
        ).disabled = select.selectedIndex < 0;
      } else if (stage === "waiting") {
        heading.textContent = "Finding a rival…";
        notice.textContent =
          exercises[Number(select.value)].name +
          " · Waiting for another player to join.";
      } else {
        heading.textContent = {
          busy: "Combat is open in another tab",
          expired: "Match expired",
          left: "Your rival left",
          offline: "Combat server unavailable",
        }[stage];
        notice.textContent =
          stage === "offline"
            ? "Online combat needs the Ascend server. Check your connection and retry."
            : "Unfinished rounds award no points.";
        button("Back to lobby", () =>
          send(stage === "left" ? "leave" : "hello"),
        );
      }
      return;
    }
    const move = exercises[state.exercise];
    heading.textContent = move.name;
    if (stage === "matched") {
      q("[role=timer]").textContent = "30";
      notice.textContent =
        (state.otherReady ? "Rival ready. " : "Match found. ") + move.cue;
      if (!state.ready)
        button("Enable camera & ready up", ready).disabled = loading;
      else notice.textContent = "Camera ready. Waiting for your rival…";
    } else if (stage === "countdown")
      notice.textContent = "Get in position · Starting soon";
    else if (stage === "live")
      notice.textContent = "Live · Complete controlled reps";
    else if (stage === "result") {
      q("[role=timer]").textContent = "End";
      heading.textContent =
        outcome === "won"
          ? "Victory · +" + state.reward + " points"
          : outcome === "lost"
            ? "Rival wins"
            : "Draw";
      if (state.departed) {
        notice.textContent = "Your rival left. Final scores are shown above.";
        q(".duel-chat").hidden = true;
      } else if (rematch === "received") {
        notice.textContent = "Your rival wants a rematch.";
        button("Accept rematch", () => send("accept"));
        button("Decline", () => send("decline"));
      } else if (rematch)
        notice.textContent =
          rematch === "sent"
            ? "Rematch requested. Waiting for a reply…"
            : "Rematch declined.";
      else if (outcome !== "won")
        button("Request rematch", () => send("request"));
      else notice.textContent = "Your rival can request a rematch.";
    }
  }
  q("form").onsubmit = (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || q("form button").disabled) return;
    input.value = "";
    const submit = q("form button");
    submit.disabled = true;
    send("chat", { text }).then(() =>
      setTimeout(() => (submit.disabled = false), 850),
    );
  };
  q(".mute").onclick = (e) => {
    muted = !muted;
    e.currentTarget.textContent = muted ? "Unmute" : "Mute";
    chat();
  };
  function leave(action = "leave") {
    stop();
    send(action);
  }
  exit.onclick = () => leave();
  q(".block").onclick = () => leave("block");
  const ticker = setInterval(() => {
    clock();
    if (
      !polling &&
      !state.departed &&
      (state.round || state.state === "waiting")
    ) {
      polling = true;
      send("poll").finally(() => (polling = false));
    }
  }, 450);
  function dispose() {
    if (closed) return;
    closed = true;
    stop();
    clearInterval(ticker);
    window.removeEventListener("pagehide", dispose);
    document.removeEventListener("visibilitychange", hide);
    transmit("leave").catch(() => {});
  }
  function hide() {
    if (document.hidden && controller) leave();
  }
  window.addEventListener("pagehide", dispose);
  document.addEventListener("visibilitychange", hide);
  send("hello");
  return dispose;
}
