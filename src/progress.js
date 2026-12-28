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
export const complete = (s) => exercises.every((e, i) => s.counts[i] >= e.goal);
export function advance(s, today = day()) {
  if (today <= s.today) return;
  const missed = today - s.today - Number(complete(s));
  if (missed) {
    const loss = Math.min(missed, s.level - 1);
    s.history.unshift({ date: today - 1, missed, change: -loss });
    s.level -= loss;
  }
  s.counts = exercises.map(() => 0);
  s.today = today;
}
export function record(s, i) {
  if (s.counts[i] >= exercises[i].goal) return;
  s.counts[i]++;
  if (complete(s)) {
    s.level++;
    s.history.unshift({ date: s.today, change: 1 });
  }
}
export function streak(s) {
  let expected = s.today - Number(!complete(s)),
    n = 0;
  for (const entry of s.history) {
    if (entry.change !== 1 || entry.date !== expected--) break;
    n++;
  }
  return n;
}
