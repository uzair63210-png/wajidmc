// Only the three quest movements have a camera classifier.
export const lessons = [
  {
    id: "squat",
    quest: 0,
    name: "Squats",
    primary: "Quads and glutes",
    support: "Adductors and core",
    steps: [
      "Stand with feet about shoulder-width apart, toes slightly out.",
      "Sit back and bend your knees in line with your toes. Keep your heels down.",
      "Stop at a comfortable depth and push through your whole foot to stand.",
    ],
  },
  {
    id: "push",
    quest: 1,
    name: "Push-ups",
    primary: "Chest and triceps",
    support: "Front shoulders and core",
    steps: [
      "Start in a plank with hands just outside shoulder width.",
      "Brace your middle. Bend your elbows back at about 45° and lower your chest.",
      "Press the floor away, lifting shoulders and hips together.",
    ],
  },
  {
    id: "jack",
    quest: 2,
    name: "Jumping jacks",
    primary: "Calves and shoulders",
    support: "Outer hips and core",
    steps: [
      "Stand tall with feet together and arms at your sides.",
      "Jump your feet apart while sweeping your arms overhead.",
      "Jump back to the start. Land softly with knees slightly bent.",
    ],
  },
  {
    id: "calf",
    name: "Calf raises",
    primary: "Calves",
    support: "Foot and ankle stabilizers",
    steps: [
      "Stand with feet hip-width apart. Use a wall for balance if needed.",
      "Lift both heels, keeping pressure even across the balls of your feet.",
      "Pause at the top and slowly lower your heels.",
    ],
  },
  {
    id: "curl",
    gear: "Dumbbells",
    name: "Biceps curls",
    primary: "Biceps",
    support: "Brachialis and forearms",
    steps: [
      "Hold light dumbbells at your sides with palms forward.",
      "Keep elbows close to your ribs. Curl the weights toward your shoulders.",
      "Lower slowly without swinging your torso.",
    ],
  },
  {
    id: "raise",
    gear: "Dumbbells",
    name: "Lateral raises",
    primary: "Side shoulders",
    support: "Upper traps and rotator cuff",
    steps: [
      "Stand tall with light dumbbells beside your thighs.",
      "With soft elbows, lift slightly forward of your sides to shoulder height.",
      "Lower slowly. Keep your shoulders away from your ears.",
    ],
  },
  {
    id: "band",
    gear: "Resistance band",
    name: "Band curls",
    primary: "Biceps",
    support: "Brachialis and forearms",
    steps: [
      "Stand on the center of a long resistance band with both feet. Grip each end.",
      "Keep your upper arms still and curl your palms toward your shoulders.",
      "Lower your hands slowly, keeping control of the band.",
    ],
  },
  {
    id: "chair",
    gear: "Chair",
    name: "Chair squats",
    primary: "Quads and glutes",
    support: "Core and hamstrings",
    steps: [
      "Place a sturdy, nonrolling chair against a wall. Stand just in front of the seat.",
      "Send hips back and bend knees until you lightly touch the seat.",
      "Keep feet planted and stand up without rocking.",
    ],
  },
];
export const equipment = [
  ...new Set(lessons.map((l) => l.gear).filter(Boolean)),
];
export const available = (lesson, gear) =>
  !lesson.gear || gear.includes(lesson.gear);

export const tips = {
  squat:
    "If your heels lift, reduce the depth and keep your whole foot planted.",
  push: "If your hips sag, stop and reset your plank before the next rep.",
  jack: "If you land heavily, slow down and soften your knees.",
  calf: "If your ankles roll out, spread your weight across the balls of your feet.",
  curl: "If you have to swing the weights up, try a lighter weight.",
  raise: "If you shrug, reduce the load and keep your neck relaxed.",
  band: "If the band pulls you forward, reduce the tension and brace your torso.",
  chair:
    "If you drop onto the seat, slow the descent and use a higher stable chair.",
};
