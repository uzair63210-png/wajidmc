// These are search associations, including stabilizers. They are not EMG
// measurements or an assertion that a movement isolates a particular muscle.
export const regions = {
  Back: ["lats", "middle back", "lower back", "traps"],
  Chest: ["chest"],
  Shoulders: ["shoulders"],
  Arms: ["biceps", "triceps", "forearms"],
  Core: ["abdominals"],
  Hips: ["glutes", "abductors", "adductors"],
  Legs: ["quadriceps", "hamstrings", "calves"],
  Neck: ["neck"],
};
export const cues = {
  lats: "Drive your elbows toward your sides. Let the shoulder blades move naturally as you reach.",
  "middle back":
    "Keep your ribs steady. Pull without jerking your torso or forcing the shoulders up.",
  "lower back":
    "Move through a controlled range. For loaded hinges, send your hips back and brace your trunk.",
  traps:
    "Use a controlled range without rolling your shoulders or reaching your chin forward.",
  chest: "Control the lowering phase and keep both shoulders comfortable.",
  shoulders:
    "Choose a pain-free arm path. Avoid leaning back to move the load.",
  biceps: "Keep your upper arms steady. Lower without swinging the weight.",
  triceps:
    "Control the elbow bend. Keep wrists aligned and avoid snapping into extension.",
  forearms:
    "Use a light load and keep the movement smooth. Avoid forcing the end range.",
  abdominals:
    "Keep breathing as you brace. Avoid using momentum or pulling on your neck.",
  glutes: "Drive through the hips and avoid arching your lower back to finish.",
  abductors:
    "Keep your pelvis steady. Reduce the range if your trunk starts to lean.",
  adductors: "Move slowly and avoid forcing a deep stretch under load.",
  quadriceps: "Keep knees tracking with toes. Maintain a stable foot position.",
  hamstrings:
    "Control the lengthening phase. Stop before your pelvis starts to twist.",
  calves:
    "Move the ankle under control. Avoid bouncing or rolling your foot to one side.",
  neck: "Keep the effort gentle. Stop if you feel pain, tingling or dizziness.",
};
export const focus = {
  Back: {
    "Latissimus dorsi":
      /pulldown|pull[- ]?up|chin[- ]?up|pullover|pull ups|mixed grip chin$|chins|rope climb|\brows?\b/i,
    "Teres major":
      /pulldown|pull[- ]?up|chin[- ]?up|pullover|pull ups|mixed grip chin$|chins|dumbbell row/i,
    Rhomboids:
      /rhomboid|\brows?\b|face pull|band pull apart|prone [wt] raise|snow angel|reverse fly|middle back shrug/i,
    "Upper trapezius":
      /shrug|upright (?:barbell |cable )?row|farmer|high pulls?\b|suitcase carry/i,
    "Middle trapezius":
      /\brows?\b|prone [tw] raise|snow angel|face pull|reverse fly|middle back|band pull apart/i,
    "Lower trapezius":
      /prone [yw] raise|scapular pull|wall slide|wall y lift|snow angel|lat pulldown|pullups|scaption/i,
    "Erector spinae":
      /deadlift|good morning|hyperextension|superman|rack pull|bird dog|bent over .*row/i,
    Multifidus:
      /bird dog|side plank|side bridge|dead bug|bear hover|suitcase carry|glute bridge march/i,
    "Quadratus lumborum":
      /side bend|side plank|side bridge|suitcase carry|windmill|one.arm side deadlift/i,
    "Infraspinatus & teres minor":
      /external rotation|cuban press|face pull|prone w raise/i,
  },
  Chest: {
    "Upper pectorals":
      /incline.*(press|fly)|low cable crossover|low-to-high band chest press/i,
    "Sternal pectorals":
      /squeeze press|bench press|push[- ]?up|floor press|chest press|dumbbell fly|cable crossover|pec deck/i,
    "Serratus anterior":
      /wall slide|scapular push|shoulder raise|serratus reach|push.up plus/i,
  },
  Shoulders: {
    "Anterior deltoid":
      /front (?!leg).*raise|shoulder press|military press|arnold press|front deltoid/i,
    "Lateral deltoid":
      /lateral raise|side lateral|upright (?:barbell |cable )?row|\bt hold|scaption/i,
    "Posterior deltoid":
      /rear delt|rear lateral|face pull|reverse fly|back fly|band pull apart|prone t raise/i,
    "Rotator cuff":
      /external rotation|internal rotation|cuban press|scaption|prone w raise/i,
  },
  Arms: {
    "Biceps brachii":
      /bicep|preacher|chin.up|barbell curl|concentration curl|dumbbell curl/i,
    Brachialis: /hammer curl|reverse curl|zottman|preacher/i,
    "Triceps long head":
      /overhead.*(?:extension|tricep)|standing dumbbell triceps extension|seated triceps press|skull crusher/i,
    "Triceps lateral & medial heads":
      /tricep|pushdown|bench dip|close.grip bench|skull crusher/i,
    "Wrist flexors":
      /wrist flexor|palms?.up.*wrist|finger curl|cable wrist curl/i,
    "Wrist extensors": /palms.down.*wrist|reverse.*wrist|wrist extensor/i,
    Brachioradialis: /hammer curl|reverse curl|zottman/i,
  },
  Core: {
    "Rectus abdominis":
      /crunch|sit.up|(?:lying|hanging) leg raise|ab roll|ab wheel|heel taps|boat hold/i,
    Obliques:
      /side bend|windmill|side bridge|oblique|side plank|russian twist|wood chop|pallof/i,
    "Transverse abdominis":
      /plank|bird dog|dead bug|pallof|heel taps|bear hover|suitcase carry/i,
  },
  Hips: {
    "Gluteus maximus":
      /glute|deadlift|squat|lunge|hip thrust|hip extension|step.up|butt lift|donkey kick/i,
    "Gluteus medius & minimus":
      /clamshell|hip abduct|monster walk|side leg raise|side bridge|thigh abductor|side plank/i,
    "Hip adductors": /adduct|sumo|plie|wide stance|side lunge/i,
    "Hip flexors":
      /hanging.*raise|(?:front|lying) leg raise|mountain climber|hip flexion|boat hold/i,
  },
  Legs: {
    "Vasti & rectus femoris":
      /squat|lunge|leg press|leg extension|wall sit|step.up/i,
    "Biceps femoris":
      /leg curl|hamstring|romanian deadlift|glute.ham|stiff.leg/i,
    "Semitendinosus & semimembranosus":
      /leg curl|hamstring curl|walkout|romanian deadlift|glute.ham|good morning/i,
    Gastrocnemius:
      /standing calf|donkey calf|calf press|(?<!reverse )calf raise|jump rope/i,
    Soleus:
      /seated .*calf|seated calf|soleus raise|bent.knee calf|calf press|standing calf/i,
    "Tibialis anterior": /dorsiflexion|tibialis|heel walk|reverse calf/i,
  },
  Neck: {
    "Deep neck flexors": /chin tuck|chin nod|isometric neck exercise . front/i,
    "Neck extensors":
      /neck extension isometric|face down plate neck|neck harness|head harness|isometric neck exercise . front/i,
    "Lateral neck muscles":
      /neck exercise . sides|lateral neck isometric|side neck|neck stretch/i,
  },
};
export const patterns = {
  calf: /^(Supported standing calf raise|Standing Calf Raises|Standing Dumbbell Calf Raise)$/,
  hamcurl: /^(Prone hamstring curl|Lying Leg Curls)$/,
  abduction: /^Side Leg Raises$/,
  sidebend: /^(Standing side bend|Dumbbell Side Bend)$/,
  donkey: /^Donkey kick$/,
  superman: /^Superman hold$/,
  row: /^(Bent-over band row|Bent Over (Barbell|Two-Dumbbell) Row.*|Smith Machine Bent Over Row|Reverse Grip Bent-Over Rows)$/i,
  seated: /^(Seated Cable Rows|Seated band row)$/,
  lat: /^(Wide-Grip Lat Pulldown|Close-Grip Front Lat Pulldown|V-Bar Pulldown|Underhand Cable Pulldowns)$/,
  hinge: /^(Romanian Deadlift|Stiff-Legged Dumbbell Deadlift)$/,
  upright: /upright (cable |barbell )?row/i,
  straight: /^(?:Rope |Standing band )?Straight-Arm Pulldown$/i,
  squat:
    /^(Barbell |Bodyweight |Dumbbell |Goblet |Front Barbell |Wide Stance Barbell |Narrow Stance |Chair )Squat$/,
  push: /^Pushups$/,
  jack: /^Jumping Jacks$/,
  curl: /^(Standing band biceps curl|Barbell Curl|Dumbbell Bicep Curl|Hammer Curls)$/,
  press:
    /^(Standing Military Press|Standing Dumbbell Press|Dumbbell Shoulder Press)$/,
  raise: /^(Side Lateral Raise|Lateral Raise - With Bands)$/,
  plank: /^Plank$/,
  wall: /^Wall sit$/,
  tee: /^Standing T hold$/,
  bridge: /^(Butt Lift \(Bridge\)|Barbell Glute Bridge)$/,
  split: /^Supported split squat$/,
  extension: /^(Leg Extensions|Seated leg extension)$/,
  legraise: /^Flat Bench Lying Leg Raise$/,
  crunch: /^Crunches$/,
  floorpress: /^Dumbbell Floor Press$/,
  overhead: /^Standing Dumbbell Triceps Extension$/,
  kickback: /^Tricep Dumbbell Kickback$/,
  boat: /^Boat hold$/,
  reverse: /^Reverse plank$/,
};
export function annotate(r) {
  const groups = [...r.primaryMuscles, ...r.secondaryMuscles];
  const areas = [],
    details = [];
  for (const [area, broad] of Object.entries(regions)) {
    // Upright rows raise the arms instead of pulling horizontally.
    const matches = Object.entries(focus[area])
      .filter(([title, re]) => {
        if (
          /upright .*row/i.test(r.name) &&
          area === "Back" &&
          title !== "Upper trapezius"
        )
          return false;
        // Compound names often mention the equipment, not the movement.
        if (title === "Vasti & rectus femoris" && /calf press/i.test(r.name))
          return false;
        if (
          title === "Sternal pectorals" &&
          /handstand|scapular push|leg-over floor/i.test(r.name)
        )
          return false;
        if (
          title === "Gastrocnemius" &&
          /seated|bent.knee|reverse/i.test(r.name)
        )
          return false;
        if (
          title === "Gluteus maximus" &&
          /clamshell|hip abduction/i.test(r.name)
        )
          return false;
        if (title === "Upper trapezius" && /middle back shrug/i.test(r.name))
          return false;
        if (title === "Lateral deltoid" && /rear lateral/i.test(r.name))
          return false;
        if (
          title === "Triceps lateral & medial heads" &&
          /cable incline pushdown/i.test(r.name)
        )
          return false;
        return re.test(r.name);
      })
      .map(([title]) => title);
    if (matches.length || groups.some((g) => broad.includes(g)))
      areas.push(area);
    details.push(...matches);
  }
  if (groups.includes("lats") && !details.includes("Latissimus dorsi"))
    details.push("Latissimus dorsi");
  return {
    ...r,
    areas,
    details,
    pattern: Object.keys(patterns).find((p) => patterns[p].test(r.name)),
  };
}
