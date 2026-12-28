import { accessories, groupOf, excluded } from "./accessories.js";
import { lessons, available } from "../trainer/library.js";
export const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const monday = (d) => d - ((d + 3) % 7);
export const restrictions = {
  "Knee or hip loading": ["squat", "chair", "jack", ...excluded("k")],
  "Wrist loading": ["push", "curl", "band", "raise", ...excluded("w")],
  "Overhead or shoulder loading": ["jack", "push", "raise", ...excluded("s")],
  "Jumping or impact": ["jack"],
  "Calf or ankle loading": ["jack", "calf", "squat", "chair", ...excluded("a")],
};
export const defaults = {
  goal: "General fitness",
  experience: "Beginner",
  days: [0, 2, 4],
  minutes: 20,
  avoid: [],
  gear: [],
  difficulty: "Comfortable",
};
export function options(profile) {
  const extended = profile.focus && profile.focus !== "Classic";
  const library = extended ? [...lessons, ...accessories] : lessons;
  return library.filter(
    (l) => available(l, profile.gear) && !profile.avoid.includes(l.id),
  );
}
// Freeze targets for each week. Mid-week ratings affect the next prescription only.
export function buildWeek(start, profile, history) {
  const eligible = options(profile);
  const prior = history.filter((h) => h.date >= start - 7 && h.date < start);
  const scale =
    profile.difficulty === "Too hard" || prior.some((h) => h.missed)
      ? 0.8
      : profile.difficulty === "Too easy" &&
          prior.filter((h) => h.change === 1).length >= profile.days.length
        ? 1.1
        : 1;
  const sets = profile.minutes <= 10 ? 1 : profile.minutes <= 20 ? 2 : 3;
  const rest =
    profile.goal === "Strength" ? 90 : profile.goal === "Endurance" ? 30 : 60;
  const order = {
    Strength: [0, 1, 2],
    "Build muscle": [1, 0, 2],
    "General fitness": [0, 2, 1],
    Endurance: [2, 0, 1],
    "Fat loss": [2, 1, 0],
  }[profile.goal];
  const difficulty = { Beginner: 1, Intermediate: 1.3, Advanced: 1.6 }[
    profile.experience
  ];
  const lastGroup = new Map(),
    used = new Map();
  const extended = profile.focus && profile.focus !== "Classic";
  return Array.from({ length: 7 }, (_, i) => {
    const slot = profile.days.indexOf(i);
    if (slot < 0) return { date: start + i, items: [] };
    const pool = order
      .map((q) => eligible.find((l) => l.quest === q))
      .filter(Boolean);
    const optional = eligible.filter((l) => l.quest == null);
    const rotate = (list, offset) =>
      list.slice(offset).concat(list.slice(0, offset));
    const selected = rotate(pool, pool.length ? slot % pool.length : 0).slice(
      0,
      2,
    );
    if (extended) {
      // Give adjacent training days a lighter prescription, and prioritize
      // movement groups that have not been scheduled in the last 24 hours.
      const adjacent = profile.days.includes((i + 6) % 7);
      if (adjacent) {
        const fresh = rotate(pool, slot % Math.max(pool.length, 1)).find(
          (l) => lastGroup.get(groupOf(l)) !== i - 1,
        );
        selected.splice(0, selected.length, ...(fresh ? [fresh] : []));
      }
      if (profile.minutes === 10 && optional.length && selected.length > 1)
        selected.pop();
      const target =
        profile.minutes === 30 ? 4 : profile.minutes === 20 ? 3 : 2;
      const score = (l) => {
        const group = groupOf(l);
        return (
          (group === profile.focus ? 10 : 0) +
          (lastGroup.has(group) ? 0 : 4) +
          (l.gear ? 1 : 0) -
          (used.get(l.id) ?? 0) * 3 -
          (lastGroup.get(group) === i - 1 ? 15 : 0)
        );
      };
      while (selected.length < target) {
        const next = optional
          .filter(
            (l) =>
              !selected.some((x) => groupOf(x) === groupOf(l)) &&
              (!adjacent || lastGroup.get(groupOf(l)) !== i - 1),
          )
          .sort((a, b) => score(b) - score(a))[0];
        if (!next) break;
        selected.push(next);
      }
      for (const l of selected) {
        lastGroup.set(groupOf(l), i);
        used.set(l.id, (used.get(l.id) ?? 0) + 1);
      }
    } else if (optional.length && profile.minutes >= 20)
      selected.push(optional[slot % optional.length]);
    const items = selected.map((l) => {
      const base = { push: 4, jack: 12, squat: 8 }[l.id] ?? 8;
      const factor =
        { Strength: 0.8, Endurance: 1.3, "Fat loss": 1.15 }[profile.goal] ?? 1;
      const reps = Math.max(
        1,
        Math.round((l.hold ? 15 : base) * difficulty * scale * factor),
      );
      // Reserve two minutes to warm up and 20 seconds per transition.
      const budget = (profile.minutes * 60 - 120) / selected.length - 20;
      const maxSets = Math.floor(
        (budget + rest) / ((l.hold ? reps : reps * 3) + rest),
      );
      return {
        id: l.id,
        quest: l.quest,
        sets: extended ? Math.max(1, Math.min(sets, maxSets)) : sets,
        reps,
        rest,
      };
    });
    return { date: start + i, items };
  });
}
export function upcoming(s) {
  return buildWeek(monday(s.today) + 7, s.preferences, s.history);
}
export function activeDay(s) {
  return s.week?.find((d) => d.date === s.today);
}

// Equipment and safety exclusions take effect immediately. Never add new
// obligations to a day already underway or retroactively revoke earned XP.
export function updateProfile(s, preferences) {
  const first = !s.preferences;
  s.preferences = preferences;
  s.gear = preferences.gear;
  if (first) {
    s.week = buildWeek(monday(s.today), preferences, s.history).filter(
      (d) =>
        d.date > s.today ||
        (d.date === s.today &&
          !s.history.some((h) => h.date === s.today && h.change === 1)),
    );
    s.weekLabel = preferences.goal + " · Up to " + preferences.minutes + " min";
  }
  const allowed = options(preferences);
  for (const day of s.week ?? []) {
    if (
      day.date < s.today ||
      s.history.some((h) => h.date === day.date && h.change === 1)
    )
      continue;
    day.items = day.items.filter((item) =>
      allowed.some((l) => l.id === item.id),
    );
    if (day.date === s.today) {
      const pending = day.items.some(
        (item) =>
          item.quest != null && s.counts[item.quest] < item.reps * item.sets,
      );
      if (!pending) day.items = day.items.filter((item) => item.quest == null);
    }
  }
}
