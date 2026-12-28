import { activeDay, upcoming } from "./planner/schedule.js";
export const exercises = [
  {
    name: "Squats",
    goal: 10,
    cue: "Turn sideways. Stand tall, lower your hips, then stand back up.",
  },
  {
    name: "Push-ups",
    goal: 5,
    cue: "Face sideways in a high plank. Bend your elbows, then press back up.",
  },
  {
    name: "Jumping jacks",
    goal: 15,
    cue: "Face forward. Start with feet together and arms down. Jump wide with hands overhead, then return.",
  },
];
export const ranks = ["E", "D", "C", "B", "A", "S"];
export const rank = (level) => ranks[Math.min(5, Math.floor((level - 1) / 5))];
// A local calendar date mapped onto UTC day numbers avoids 23/25-hour DST days.
export function day(date = new Date()) {
  return (
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
  );
}
export function fresh(today = day()) {
  return {
    today,
    level: 1,
    counts: exercises.map(() => 0),
    history: [],
    name: "Hunter",
  };
}
export function targets(s) {
  const planned = activeDay(s);
  return exercises.map((e, i) => {
    const item = planned?.items.find((x) => x.quest === i);
    return {
      ...e,
      index: i,
      goal: planned ? (item ? item.sets * item.reps : 0) : e.goal,
      item,
    };
  });
}
export function required(s) {
  const list = targets(s);
  const plan = activeDay(s);
  return plan
    ? plan.items.filter((x) => x.quest != null).map((x) => list[x.quest])
    : list;
}
export function complete(s) {
  const tasks = required(s);
  return tasks.length > 0 && tasks.every((e) => s.counts[e.index] >= e.goal);
}
export function advance(s, today = day()) {
  // Settle each elapsed date against its own schedule, including offline gaps.
  while (s.today < today) {
    if (required(s).length && !complete(s)) {
      const loss = Math.min(1, s.level - 1);
      s.history.unshift({ date: s.today, missed: 1, change: -loss });
      s.level -= loss;
    }
    if (s.preferences && (s.today + 4) % 7 === 0) {
      s.week = upcoming(s);
      s.weekLabel =
        s.preferences.goal + " · Up to " + s.preferences.minutes + " min";
    }
    s.today++;
    s.counts = exercises.map(() => 0);
  }
}
export function record(s, i) {
  if (s.counts[i] >= targets(s)[i].goal) return;
  s.counts[i]++;
  if (complete(s)) {
    s.level++;
    s.history.unshift({ date: s.today, change: 1 });
  }
}
export function streak(s) {
  const breakIndex = s.history.findIndex((h) => h.change !== 1);
  return breakIndex < 0 ? s.history.length : breakIndex;
}
