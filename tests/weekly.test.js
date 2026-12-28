import test from "node:test";
import assert from "node:assert/strict";
import {
  buildWeek,
  defaults,
  upcoming,
  updateProfile,
} from "../src/planner/schedule.js";
import {
  advance,
  complete,
  day,
  fresh,
  record,
  required,
  streak,
} from "../src/progress.js";

// Monday immediately before a calendar-year boundary.
const start = day(new Date(2025, 11, 29));

function scheduled(overrides = {}) {
  const state = fresh(start);
  state.preferences = { ...defaults, ...overrides };
  state.week = buildWeek(start, state.preferences, []);
  return state;
}

function finish(state) {
  for (const { index, goal } of required(state)) {
    for (let n = 0; n < goal; n++) record(state, index);
  }
}

test("upcoming spans Monday through Sunday and honors availability, gear and exclusions", () => {
  const state = scheduled({
    days: [1, 4],
    gear: ["Chair"],
    avoid: ["jack", "calf"],
  });
  advance(state, start + 6);
  const week = upcoming(state);
  assert.equal(week.length, 7);
  assert.equal(week[0].date, day(new Date(2026, 0, 5)));
  assert.equal(week[6].date, day(new Date(2026, 0, 11)));
  assert.deepEqual(
    week.map((d) => d.items.length > 0),
    [false, true, false, false, true, false, false],
  );
  const items = week.flatMap((d) => d.items);
  assert.ok(items.some((item) => item.id === "chair"));
  assert.ok(
    items.every((item) => ["squat", "push", "chair"].includes(item.id)),
  );
});

test("camera sets earn one level, while rest days preserve streaks and award no XP", () => {
  const s = scheduled({ days: [0, 2], minutes: 20 });
  const [exercise] = required(s);
  const item = s.week[0].items.find((it) => it.quest === exercise.index);
  assert.equal(exercise.goal, item.sets * item.reps);
  const skipped = [0, 1, 2].find(
    (i) => !required(s).some((e) => e.index === i),
  );
  record(s, skipped);
  assert.equal(s.counts[skipped], 0);
  finish(s);
  finish(s);
  assert.equal(s.level, 2);
  assert.equal(complete(s), true);
  advance(s, start + 1);
  assert.equal(complete(s), false);
  record(s, 0);
  assert.equal(s.level, 2);
  assert.deepEqual(s.counts, [0, 0, 0]);
  advance(s, start + 2);
  finish(s);
  assert.equal(streak(s), 2);
  assert.equal(s.level, 3);
});

test("a gap spanning two weeks settles only scheduled dates, including Sundays", () => {
  const s = scheduled({ days: [0, 6] });
  s.level = 6;
  finish(s);
  advance(s, start + 14);
  assert.equal(s.level, 4);
  assert.equal(streak(s), 0);
  assert.deepEqual(
    s.history.filter((h) => h.missed).map((h) => h.date),
    [start + 13, start + 7, start + 6],
  );
  advance(s, start + 14);
  assert.equal(s.level, 4);
  advance(s, start + 42);
  assert.equal(s.level, 1);
});

test("optional practice alone never creates missed-workout penalties", () => {
  const s = scheduled({ avoid: ["squat", "push", "jack"] });
  s.level = 9;
  assert.ok(s.week[0].items.length);
  assert.deepEqual(required(s), []);
  advance(s, start + 21);
  assert.equal(s.level, 9);
  assert.deepEqual(s.history, []);
});

test("ratings and training history adjust the next week without rewriting today", () => {
  const s = scheduled({ days: [0] });
  const original = structuredClone(s.week);
  const reps = () => upcoming(s)[0].items.find((it) => it.id === "squat").reps;
  const base = reps();
  finish(s);
  s.preferences.difficulty = "Too easy";
  assert.ok(reps() > base);
  s.preferences.difficulty = "Too hard";
  assert.ok(reps() < base);
  assert.deepEqual(s.week, original);
  const next = upcoming(s);
  advance(s, start + 7);
  assert.deepEqual(s.week, next);
});

test("enabling a plan after a legacy quest preserves its reward without a second chance at XP", () => {
  const s = fresh(start);
  finish(s);
  updateProfile(s, defaults);
  const offline = structuredClone(s);
  advance(offline, start + 1);
  assert.equal(offline.level, 2);
  assert.equal(offline.history.length, 1);
  finish(s);
  assert.equal(s.level, 2);
  assert.equal(s.history.length, 1);
});

test("new limitations immediately remove exercises from remaining days", () => {
  const s = scheduled({ gear: ["Dumbbells"] });
  s.level = 4;
  const avoid = ["squat", "jack", "push"];
  updateProfile(s, { ...defaults, avoid, gear: [] });
  assert.deepEqual(required(s), []);
  for (const d of s.week) {
    assert.ok(d.items.every((item) => item.id === "calf"));
  }
  advance(s, start + 7);
  assert.equal(s.level, 4);
});

test("balanced templates rotate groups and obey restrictions on consecutive days", async () => {
  const { groupOf, accessories } =
    await import("../src/planner/accessories.js");
  const { lessons } = await import("../src/trainer/library.js");
  const { restrictions } = await import("../src/planner/schedule.js");
  const library = [...lessons, ...accessories];
  const avoid = restrictions["Wrist loading"];
  const week = buildWeek(
    start,
    { ...defaults, focus: "Balanced", days: [0, 1, 2, 4], avoid },
    [],
  );
  let last = [];
  for (const { items } of week) {
    const groups = items.map((item) => {
      const l = library.find((x) => x.id === item.id);
      assert.ok(!l.gear && !avoid.includes(l.id));
      return groupOf(l);
    });
    assert.equal(groups.length, new Set(groups).size);
    assert.ok(groups.every((g) => !last.includes(g)));
    last = groups;
  }
  const back = buildWeek(
    start,
    { ...defaults, focus: "Back", minutes: 10, gear: ["Resistance band"] },
    [],
  );
  assert.ok(back[0].items.some((x) => x.id === "ascend-seated-band-row"));
  const balanced = buildWeek(start, { ...defaults, focus: "Balanced" }, []);
  const groups = balanced.flatMap((d) =>
    d.items.map((item) => groupOf(library.find((l) => l.id === item.id))),
  );
  for (const group of ["Core", "Back", "Upper body", "Lower body"])
    assert.ok(groups.includes(group));
});
