# Ascend

Mobile-friendly fitness web app. Use Node 22.12+ and run `npm ci`, then `npm run dev`. Open the localhost address printed by Vite. For a phone, serve the production build at the root of an HTTPS site with camera permission enabled.

- `npm test` runs movement and calendar checks.
- `npm run build` produces the static site in dist.
- `src/app.js` handles navigation, browser storage and workout dialogs.
- `src/dashboard.js` renders the dashboard and exercise artwork.
- `src/progress.js` defines goals, ranks, XP rewards and local calendar rules.
- `src/tracking/session.js` owns video, inference and cleanup.
- `src/tracking/movement.js` classifies body positions and counts complete cycles.

Each local day starts a new quest. All three exercises earn one level together. Each missed day costs one level down to level 1. Progress lives in this browser's local storage. Clearing site data resets it.

## Camera

Frame your full body in good light. Use a side view for squats and push-ups and a front view for jacks. Pause briefly at each endpoint. The tracker estimates movements from 2D joint positions and can miscount. It does not assess safe form. Frames stay on the device.

Uses Google's [MediaPipe Pose Landmarker Lite](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task) v1 in public/pose.task. npm install copies matching WASM files from the MediaPipe package. The app needs no API keys.

## Trainer

Open Trainer to choose equipment or use bodyweight only. Edit equipment at any time. Browse all exercises includes lessons requiring gear you don't own. Orange marks the main muscle groups schematically. Pause or scrub to inspect a position. With reduced motion enabled, demos start paused.

- src/trainer/library.js stores exercise cues, muscle groups and equipment requirements.
- src/trainer/coach.js draws joint-based movement on a canvas.
- src/trainer/view.js manages lesson selection, equipment preferences and playback.

Only the three daily quest exercises support camera verification. Other lessons are for practice. To test the trainer, run npm run build, start npx vite preview on port 4173 and run node tests/trainer.mjs with Chromium installed at /usr/bin/chromium.

## Planning and progression

Open **Plan** to set your goal, time budget, training days, available gear, experience and movement exclusions. This replaces the default daily quest with scheduled tasks starting this week. The preview shows next Monday through Sunday. A weekly plan uses coached exercises, with automatic alternatives from eligible movements. Keep selections current using Edit plan. Schedule changes apply on Monday. Newly excluded exercises are removed immediately from unfinished days. Each scheduled camera workout earns one level on completion. Rest and practice-only days are protected. Weekly targets adjust with completion and the difficulty rating. The plan is template-based. Browser storage holds preferences and progress.

## Catalog provenance

Trainer includes a searchable directory of 895 text guides imported from [Free Exercise DB](https://github.com/yuhonas/free-exercise-db/tree/a304abf2afcf2d2e89db658431f2a1ae52b5ebf1) under [The Unlicense](https://github.com/yuhonas/free-exercise-db/blob/a304abf2afcf2d2e89db658431f2a1ae52b5ebf1/LICENSE). Rebuild with `node scripts/catalog.mjs path/to/exercises.json` using the upstream dist/exercises.json (SHA-256 92bc8e1dc8f083023edfdf3e10eae7e829e9f64d3d3631d7d268b438b38dc248). Two entries without steps were skipped. Upstream images are excluded. The directory shows reference text, which has not been individually checked by a trainer.

## Live coach

Eight original Three.js demonstrations use a joint rig with highlighted muscle groups and optional equipment. Switch avatars, rotate, zoom or play at half speed. Without WebGL2 the 2D demonstrations remain available. Three movements (squats, push-ups, jumping jacks) support live camera practice. Pose estimates drive the demonstration and rule-based cues for partial motion, hip alignment and arm height. Speech depends on browser support. The camera cannot judge all technique errors. No custom classifier has been validated on real users. See [training notes](training/README.md) for the separate offline model pipeline.

Run `npm test` for progression and pose checks. With the production preview running on localhost:4173, use `node tests/plan-browser.mjs` for the planner, avatar controls and catalog, and `node tests/browser.mjs` for simulated camera access and denial.
