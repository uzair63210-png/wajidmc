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
