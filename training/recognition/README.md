# Local exercise recognition

Run from the project root with Node 22.12+.

```sh
node training/recognition/train.mjs
node --test tests/practice.test.js
```

The first command generates `src/practice/model.json` and `training/recognition/report.json`. The model is bundled with the client. The camera uses the same local MediaPipe Pose Landmarker and WebAssembly binaries as daily quests. No API key, network inference, recording upload or persistent camera telemetry is required. A static host must serve the local assets.

## Data and evaluation

All training and evaluation sequences were generated in `simulate.mjs`. No recordings were used. The deterministic rigs vary limb lengths, camera roll, mirroring, motion amplitude, timing, phase, projected width, partial occlusion of the farther side and joint noise. Profile IDs 0–79 are used only for fitting and IDs 80–99 only for evaluation. Each profile contributes six two-second sequences for each of 32 classes. The idle class is included to reject neutral standing.

The model estimates a standardized nearest centroid from rolling pose statistics. Twelve features measure knee bend, elbow bend, upper arm angle, torso orientation, wrist height, shoulder–hip–ankle alignment, ankle height relative to the hip, frontal stance width, knee angle asymmetry, heel elevation relative to the toe, shoulder tilt and relative ankle height asymmetry. Stance width is disabled for side views to avoid camera foreshortening. Each feature contributes 10th, 50th and 90th percentiles plus its interdecile range. An outlier radius learned from training distances and a relative distance margin reject uncertain windows.

Version `ascend-window-4` trained on 15,360 windows and matched 3,839 of 3,840 synthetic evaluation windows. One jumping jack was rejected. A second stress split (profiles 200–219) uses more horizontal compression, larger joint noise and faster tempo changes. Of 3,840 synthetic stress windows, 3,758 matched and 82 were rejected. **This is simulator-only classification performance.** It says nothing about actual human accuracy, camera reliability, rep accuracy or safety. All splits share the same motion templates and noise family. There is no validation on real subjects. In particular, a visible pose cannot prove that weights or a wall are present. Floor poses can look alike in projection, including a high plank and a reverse plank. A camera can also miss limb crossings and confuse a slow repetition with a hold.

## Practice behavior

The user selects a movement. Frames are sampled near 10 Hz. At least 1.4 seconds of reliable observations are required. A model match plus a complete ready–active–ready sequence credits a practice rep. Static holds accrue time only during matching visible positions.

| Group | Movements |
|---|---|
| Bodyweight | Squat, push-up, jumping jack |
| Gym | Biceps curl, shoulder press, lateral raise |
| Back | Bent-over row, seated cable row, lat pulldown, Romanian deadlift, upright row, straight-arm pulldown |
| Legs and glutes | Glute bridge, split squat, seated leg extension, standing calf raise, prone hamstring curl, standing side leg raise, donkey kick |
| Core | Lying leg raise, abdominal crunch, standing side bend |
| Chest and triceps | Dumbbell floor press, overhead triceps extension, triceps kickback |
| Static holds | Forearm plank, wall sit, T hold, boat hold, reverse plank, Superman hold |

Split squats and donkey kicks require both knees and ankles in view. Calf raises require a heel and toe visible from the side. Sloped floors or a tilted camera can distort the foot and shoulder angles used for calf raises and side bends. Losing visibility clears the window and incomplete movement. Switching exercises, leaving the page or hiding the tab stops capture. Practice awards no levels and does not modify the daily tracker.

For a future human validation, obtain licensed clips with explicit subject identifiers, compare participants held out across camera angles and devices, and measure missed repetitions, false credits and held-time error separately. The form assessment scripts in the parent directory are a separate experimental pipeline.
