# Local exercise recognition

Run from the project root with Node 22.12+.

```sh
node training/recognition/train.mjs
node --test tests/practice.test.js
```

The first command generates `src/practice/model.json` and `training/recognition/report.json`. The model is bundled with the client. The camera uses the same local MediaPipe Pose Landmarker and WebAssembly binaries as daily quests. No API key, network inference, recording upload or persistent camera telemetry is required. A static host must serve the local assets.

## Data and evaluation

All training and evaluation sequences were generated in `simulate.mjs`. No recordings were used. The deterministic rigs vary limb lengths, camera roll, mirroring, motion amplitude, timing, phase and joint noise. Profile IDs 0–79 are used only for fitting and IDs 80–99 only for evaluation. Each profile contributes six two-second sequences for each of ten classes. The idle class is included to reject neutral standing.

The model estimates a standardized nearest centroid from rolling pose statistics. Six features measure knee bend, elbow bend, upper arm angle, torso orientation, wrist height and hip alignment. Each feature contributes 10th, 50th and 90th percentiles plus its interdecile range. An outlier radius learned from training distances and a relative distance margin reject uncertain windows.

The frozen run matched 1,193 of 1,200 synthetic evaluation windows. Six jumping jacks were classified as lateral raises and one was rejected. **This is simulator-only classification performance.** It says nothing about actual human accuracy, camera reliability, rep accuracy or safety. All splits share the same motion templates and noise family. There is no validation on real subjects. In particular, a visible pose cannot prove that weights or a wall are present.

## Practice behavior

The user selects a movement. Frames are sampled near 10 Hz. At least 1.4 seconds of reliable observations are required. A model match plus a complete ready–active–ready sequence credits a practice rep for a squat, push-up, jumping jack, biceps curl, shoulder press or lateral raise. Forearm planks, wall sits and T holds accrue time only during matching visible positions. Losing visibility clears the window and incomplete movement. Switching exercises, leaving the page or hiding the tab stops capture. Practice awards no levels and does not modify the daily tracker.

For a future human validation, obtain licensed clips with explicit subject identifiers, compare participants held out across camera angles and devices, and measure missed repetitions, false credits and held-time error separately. The form assessment scripts in the parent directory are a separate experimental pipeline.
