# Offline form classification

This is a research pipeline. **No model has been validated on human exercise footage.** It does not replace the app's existing on-device pose detection. Nothing in the app collects or sends camera recordings for training.

Run from the project root after `npm ci`. The video step requires ffmpeg and Chromium (set `CHROMIUM` to override /usr/bin/chromium).

## Reproduce the checks

```sh
node training/smoke.mjs
```

This generates 72 artificial joint measurement sequences representing 12 simulated people. For each movement, 16 sequences train and eight from four separate simulated identities test the model. The three deliberately separable fixtures produced 4 true positives, 4 true negatives and zero errors per exercise. The harness also checks missing observations and deliberately injects a subject split violation to verify rejection. These metrics only test the plumbing. A separate one-second blank video was rejected by the extractor as expected.

## Training on authorized clips

Place a manifest and licensed or consented videos in the ignored training/private directory. Use a single complete repetition per clip lasting 1–10 seconds. Clip paths are relative to the manifest. Use stable pseudonyms across recordings and assign all clips of each person to the same split. The following shows a single row. Both labels must be represented for every exercise in both splits.

```json
{
  "provenance": {
    "source": "collection identifier",
    "license": "permission reference",
    "version": "1"
  },
  "samples": [
    {
      "file": "clip-001.mp4",
      "exercise": "squat",
      "subject": "p01",
      "split": "train",
      "label": "ok"
    }
  ]
}
```

| Exercise | Camera | Labels               | Measurements                                                       |
| -------- | ------ | -------------------- | ------------------------------------------------------------------ |
| squat    | Side   | ok, short-range      | knee and hip flexion angles                                        |
| push     | Side   | ok, hips-out-of-line | elbow and trunk angles                                             |
| jack     | Front  | ok, low-arms         | lower wrist height and ankle separation relative to shoulder width |

Only use sequences reviewed for the corresponding defect. Other faults, alternative techniques and ambiguous clips should be excluded. Check that different encodings of the same clip do not cross splits. Subject IDs and file hashes are checked automatically. Do not reuse held-out people while tuning.

```sh
mkdir -p training/outputs
node training/extract.mjs training/private/manifest.json training/outputs/poses.json
node training/train.mjs training/outputs/poses.json training/outputs/candidates.json
```

The extraction step reads local files at 12 fps, resizes with letterboxing, and runs the bundled Lite landmark detector with locally intercepted requests. The output records the pose model SHA-256 and source metadata. The trainer fits a class-balanced logistic model with ridge regularization on per-repetition 10th, 50th and 90th percentiles. Each exported candidate has its own held-out confusion matrix, precision and recall (fault is positive), split sizes and coefficients. The bundle records its schema and the input SHA-256.

## Browser evaluation contract

Import `measure` and `classify` from inference.js. Pass exercise ID and a single frame of MediaPipe pixel-space joints with x, y, visibility and inside fields to measure. Preserve null outputs in sequence order. Call `classify(bundle.models.find(m => m.exercise === id), id, sequence)` once per completed rep. It returns a label and raw decision score or null for fewer than eight usable frames or less than 85% visibility.

The model export is marked `approvedForLiveUse: false`. Keep candidate artifacts out of the deployed app until independent evaluation covers actual device cameras, varied subjects, movement adaptations and real-time pose sampling. Check false warnings, missed defects, latency and dropped frames before enabling any cue.

## Sources considered

[PushUpBench](https://huggingface.co/datasets/anonymousatom/pushupbench) labels repetition counts. [OPPO2026](https://huggingface.co/datasets/YvonnePotter/OPPO2026_squat-lunge-deadlift-analysis) contains still images rather than participant-separated rep sequences. [Fitness-AQA](https://github.com/ParitoshParmar/Fitness-AQA) requires a separate data agreement and is restricted to noncommercial use. None was included in training.
